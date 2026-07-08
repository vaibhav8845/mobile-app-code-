import type { OpportunityItem } from '../components/ui';

export function normalizeSkillLabel(value: string): string {
  return String(value ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9+#.\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractResumeSkillNames(resume: any): string[] {
  const content = resume?.content;
  if (!content || typeof content !== 'object') return [];

  const names: string[] = [];

  if (Array.isArray(content?.skills)) {
    content.skills.forEach((skill: any) => {
      const name = skill?.name ?? skill?.skillName ?? skill;
      if (name) names.push(String(name));
    });
  }

  if (Array.isArray(content?.experience)) {
    content.experience.forEach((item: any) => {
      if (Array.isArray(item?.skills)) {
        item.skills.forEach((skill: any) => {
          if (skill) names.push(String(skill));
        });
      }
      if (item?.jobTitle) names.push(String(item.jobTitle));
      if (item?.companyName) names.push(String(item.companyName));
    });
  }

  if (Array.isArray(content?.projects)) {
    content.projects.forEach((item: any) => {
      if (item?.title) names.push(String(item.title));
      if (Array.isArray(item?.technologies)) {
        item.technologies.forEach((skill: any) => {
          if (skill) names.push(String(skill));
        });
      }
    });
  }

  if (content?.personalInfo?.headline) names.push(String(content.personalInfo.headline));
  if (content?.personalInfo?.summary) names.push(String(content.personalInfo.summary));
  if (content?.extractedText) names.push(String(content.extractedText));

  return names;
}

export function extractCandidateSignals(candidateProfile: any, resumes: any[]) {
  const skills = new Set<string>();
  const resumeTextChunks: string[] = [];

  const addSkill = (value?: string | null) => {
    const normalized = normalizeSkillLabel(String(value ?? ''));
    if (normalized) skills.add(normalized);
  };

  if (Array.isArray(candidateProfile?.skills)) {
    candidateProfile.skills.forEach((skill: any) => {
      addSkill(skill?.skillName ?? skill?.name);
    });
  }

  if (typeof candidateProfile?.skills_and_proficiencies === 'string') {
    candidateProfile.skills_and_proficiencies
      .split(',')
      .map((value: string) => value.trim())
      .filter(Boolean)
      .forEach(addSkill);
  }

  resumes.forEach((resume: any) => {
    const skillNames = extractResumeSkillNames(resume);
    skillNames.forEach(addSkill);

    const normalizedResumeText = skillNames
      .map(value => normalizeSkillLabel(value))
      .filter(Boolean)
      .join(' ');

    if (normalizedResumeText) {
      resumeTextChunks.push(normalizedResumeText);
    }
  });

  return {
    skills,
    resumeText: resumeTextChunks.join(' '),
  };
}

export function getOpportunityMatchScore(
  item: OpportunityItem,
  candidateSkills: Set<string>,
  candidateResumeText: string,
  recommendedIds: Set<string> = new Set(),
): number {
  let score = 0;

  if (recommendedIds.has(item.id)) {
    score += 1000;
  }

  const opportunitySkills = Array.isArray(item.skills) ? item.skills : [];
  opportunitySkills.forEach(skill => {
    const normalized = normalizeSkillLabel(skill?.name ?? '');
    if (!normalized) return;

    if (candidateSkills.has(normalized)) {
      score += 100;
      return;
    }

    if (candidateResumeText.includes(normalized)) {
      score += 60;
    }
  });

  const titleTokens = normalizeSkillLabel(item.title ?? '').split(' ').filter(Boolean);
  titleTokens.forEach(token => {
    if (token.length < 3) return;
    if (candidateSkills.has(token)) score += 20;
    else if (candidateResumeText.includes(token)) score += 10;
  });

  return score;
}

export function prioritizeMatchedOpportunities(
  latestItems: OpportunityItem[],
  recommendedItems: OpportunityItem[],
  candidateSkills: Set<string>,
  candidateResumeText: string,
) {
  if (!latestItems.length) return latestItems;

  const recommendedIds = new Set(recommendedItems.map(item => item.id));

  return [...latestItems].sort((first, second) => {
    const secondScore = getOpportunityMatchScore(second, candidateSkills, candidateResumeText, recommendedIds);
    const firstScore = getOpportunityMatchScore(first, candidateSkills, candidateResumeText, recommendedIds);

    if (secondScore !== firstScore) {
      return secondScore - firstScore;
    }

    const secondDate = second.postedDate ? new Date(second.postedDate).getTime() : 0;
    const firstDate = first.postedDate ? new Date(first.postedDate).getTime() : 0;
    return secondDate - firstDate;
  });
}

export function mergeRecommendedIntoLatest(
  latestItems: OpportunityItem[],
  recommendedItems: OpportunityItem[],
  candidateSkills: Set<string>,
  candidateResumeText: string,
) {
  const recommendedMap = new Map(recommendedItems.map(item => [item.id, item]));
  const merged = [...recommendedItems];

  latestItems.forEach(item => {
    if (!recommendedMap.has(item.id)) {
      merged.push(item);
    }
  });

  return prioritizeMatchedOpportunities(merged, recommendedItems, candidateSkills, candidateResumeText);
}
