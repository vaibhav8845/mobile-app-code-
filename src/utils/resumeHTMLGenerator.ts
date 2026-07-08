interface EducationItem {
  institution: string;
  degree: string;
  field?: string;
  date?: string;
  description?: string;
}

interface ExperienceItem {
  company: string;
  position: string;
  date?: string;
  description?: string;
  highlights?: string[];
}

interface ProjectItem {
  name: string;
  description?: string;
  date?: string;
}

interface ResumeData {
  basics: {
    fullName: string;
    email: string;
    phone: string;
    location: string;
    website?: string;
    headline?: string;
    summary?: string;
  };
  experience: string[] | ExperienceItem[];
  skills: string[];
  education?: EducationItem[];
  languages?: string[];
  projects?: ProjectItem[];
  links?: string[];
  basicsWebsite?: string;
}

interface ResumeTheme {
  primaryColor?: string;
  backgroundColor?: string;
  textColor?: string;
}

const hexToRgb = (hex: string) => {
  const normalized = hex.replace('#', '');
  const full = normalized.length === 3
    ? normalized.split('').map(ch => ch + ch).join('')
    : normalized;

  const value = parseInt(full, 16);
  return {
    r: (value >> 16) & 255,
    g: (value >> 8) & 255,
    b: value & 255,
  };
};

const rgbToHex = (r: number, g: number, b: number) =>
  `#${[r, g, b].map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('')}`;

const mixColor = (base: string, target: string, weight: number) => {
  const a = hexToRgb(base);
  const b = hexToRgb(target);
  return rgbToHex(
    a.r + (b.r - a.r) * weight,
    a.g + (b.g - a.g) * weight,
    a.b + (b.b - a.b) * weight,
  );
};

const lighten = (hex: string, weight: number) => mixColor(hex, '#ffffff', weight);
const darken = (hex: string, weight: number) => mixColor(hex, '#000000', weight);

const getThemePalette = (theme: ResumeTheme = {}) => {
  const primary = theme.primaryColor || '#3498db';
  const text = theme.textColor || darken(primary, 0.45);
  const background = theme.backgroundColor || lighten(primary, 0.9);
  const surface = lighten(primary, 0.88);
  const muted = lighten(primary, 0.55);
  const border = lighten(primary, 0.72);

  return { primary, text, background, surface, muted, border };
};

// Helper function to get experience text as HTML bullet list
const getExperienceText = (exp: string | ExperienceItem): string => {
  if (typeof exp === 'string') {
    // Split by newline bullet separators if present
    const lines = exp.split(/\n[•\-]\s*/).map(s => s.replace(/^[•\-]\s*/, '').trim()).filter(Boolean);
    if (lines.length > 1) {
      return `<ul style="margin: 0; padding-left: 16px;">${lines.map(l => `<li style="margin-bottom: 3px;">${l}</li>`).join('')}</ul>`;
    }
    return exp;
  }
  // Prefer highlights array for proper bullet list rendering
  if (Array.isArray(exp.highlights) && exp.highlights.length > 0) {
    return `<ul style="margin: 0; padding-left: 16px;">${exp.highlights.map(h => `<li style="margin-bottom: 3px;">${h}</li>`).join('')}</ul>`;
  }
  if (exp.description) {
    // Split description by newline bullet separators
    const lines = exp.description.split(/\n[•\-]\s*/).map(s => s.replace(/^[•\-]\s*/, '').trim()).filter(Boolean);
    if (lines.length > 1) {
      return `<ul style="margin: 0; padding-left: 16px;">${lines.map(l => `<li style="margin-bottom: 3px;">${l}</li>`).join('')}</ul>`;
    }
    return exp.description;
  }
  return '';
};

// Helper function to get experience period
const getExperiencePeriod = (exp: string | ExperienceItem, index: number): string => {
  if (typeof exp === 'string') return `${2013 + index * 2} - ${2015 + index * 2}`;
  return exp.date || `${2013 + index * 2} - ${2015 + index * 2}`;
};

// Helper function to get experience title
const getExperienceTitle = (exp: string | ExperienceItem): string => {
  if (typeof exp === 'string') return '';
  return `${exp.position || ''} at ${exp.company || ''}`.trim();
};

export const generateThiagoBragaHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const primary = theme.primaryColor || '#3498db';
  const background = theme.backgroundColor || '#f5f5f5';
  const text = theme.textColor || '#333';
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 40px; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Arial', sans-serif; font-size: 12px; line-height: 1.6; color: ${text}; }
    .container { display: flex; width: 210mm; min-height: 297mm; background: white; }
    .sidebar { width: 35%; background: ${background}; padding: 30px 20px; }
    .main-content { width: 65%; padding: 30px; }
    .name { font-size: 24px; font-weight: bold; margin-bottom: 5px; color: ${text}; }
    .contact-item { display: flex; align-items: center; margin-bottom: 8px; font-size: 11px; color: #555; }
    .contact-item svg { width: 14px; height: 14px; margin-right: 8px; fill: ${primary}; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 14px; font-weight: bold; color: ${primary}; margin-bottom: 12px; padding-bottom: 5px; border-bottom: 2px solid ${primary}; display: flex; align-items: center; }
    .section-title svg { width: 16px; height: 16px; margin-right: 8px; fill: ${primary}; }
    .summary { font-size: 11px; color: #555; line-height: 1.5; }
    .skill-item { background: ${primary}; color: white; padding: 5px 10px; margin: 5px 5px 5px 0; display: inline-block; border-radius: 3px; font-size: 10px; }
    .experience-item { margin-bottom: 15px; padding-left: 15px; border-left: 3px solid ${primary}; }
    .experience-text { font-size: 11px; color: #555; line-height: 1.5; margin-bottom: 8px; }
  </style>
</head>
<body>
  <div class="container">
    <div class="main-content">
      <div class="section">
        <h1 class="name">${data.basics.fullName}</h1>
        <div class="contact-item">
          <svg viewBox="0 0 24 24"><path d="M12 2L2 7v10c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V7l-10-5zm0 18c-3.31 0-6-2.69-6-6s2.69-6 6-6 6 2.69 6 6-2.69 6-6 6z"/></svg>
          ${data.basics.location}
        </div>
        <div class="contact-item">
          <svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
          ${data.basics.email}
        </div>
        <div class="contact-item">
          <svg viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
          ${data.basics.phone}
        </div>
      </div>

      <div class="section">
        <div class="section-title">
          <svg viewBox="0 0 24 24"><path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z"/></svg>
          Professional Summary
        </div>
        <p class="summary">${data.basics.summary || 'PHP & JavaScript developer with extensive experience in web technologies.'}</p>
      </div>
      
      <div class="section">
        <div class="section-title">
          <svg viewBox="0 0 24 24"><path d="M20 6h-4V4c0-1.11-.89-2-2-2h-4c-1.11 0-2 .89-2 2v2H4c-1.11 0-1.99.89-1.99 2L2 19c0 1.11.89 2 2 2h16c1.11 0 2-.89 2-2V8c0-1.11-.89-2-2-2zm-6 0h-4V4h4v2z"/></svg>
          Employment History
        </div>
        ${data.experience.map((exp, index) => `
          <div class="experience-item">
            ${getExperienceTitle(exp) ? `<p style="font-weight: bold; margin-bottom: 5px;">${getExperienceTitle(exp)}</p>` : ''}
            ${getExperiencePeriod(exp, index) ? `<p style="font-size: 10px; color: ${primary}; margin-bottom: 5px;">${getExperiencePeriod(exp, index)}</p>` : ''}
            <div class="experience-text">${getExperienceText(exp)}</div>
          </div>
        `).join('')}
      </div>
      
      ${data.education && data.education.length > 0 ? `
      <div class="section">
        <div class="section-title">
          <svg viewBox="0 0 24 24"><path d="M5 13.18v4L12 21l7-3.82v-4L12 17l-7-3.82zM12 3L1 9l11 6 9-4.91V17h2V9L12 3z"/></svg>
          Education
        </div>
        ${data.education.map(edu => `
          <div class="experience-item">
            <p style="font-weight: bold; margin-bottom: 3px;">${edu.degree || ''} ${edu.field ? `in ${edu.field}` : ''}</p>
            <p style="font-size: 10px; color: #555; margin-bottom: 3px;">${edu.institution || ''}</p>
            ${edu.date ? `<p style="font-size: 10px; color: ${primary};">${edu.date}</p>` : ''}
          </div>
        `).join('')}
      </div>
      ` : ''}
    </div>

    <div class="sidebar">
      <div class="section">
        <div class="section-title">
          <svg viewBox="0 0 24 24"><path d="M9 11H7v2h2v-2zm4 0h-2v2h2v-2zm4 0h-2v2h2v-2zm2-7h-1V2h-2v2H8V2H6v2H5c-1.11 0-1.99.9-1.99 2L3 20c0 1.1.89 2 2 2h14c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 16H5V9h14v11z"/></svg>
          Skills
        </div>
        <div>
          ${data.skills.map(skill => `<span class="skill-item">${skill}</span>`).join('')}
        </div>
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

export const generateStephenColbertHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const primary = theme.primaryColor || '#00b4d8';
  const background = theme.backgroundColor || '#0077b6';
  const text = theme.textColor || '#333';
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 40px; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Arial', sans-serif; font-size: 12px; line-height: 1.6; color: ${text}; }
    .container { display: flex; width: 210mm; min-height: 297mm; background: white; }
    .left-panel { width: 35%; background: linear-gradient(135deg, ${primary} 0%, ${background} 100%); padding: 40px 25px; color: white; }
    .main-content { width: 65%; padding: 40px 35px; background: white; }
    .photo-circle { width: 120px; height: 120px; border-radius: 50%; background: #333; margin: 0 auto 20px; overflow: hidden; }
    .name { font-size: 22px; font-weight: bold; text-align: center; margin-bottom: 5px; text-transform: uppercase; letter-spacing: 2px; }
    .title { font-size: 12px; text-align: center; margin-bottom: 25px; opacity: 0.9; }
    .contact-item { display: flex; align-items: center; margin-bottom: 12px; font-size: 10px; }
    .contact-icon { width: 30px; height: 30px; background: white; border-radius: 50%; display: flex; align-items: center; justify-content: center; margin-right: 10px; }
    .contact-icon svg { width: 16px; height: 16px; fill: ${primary}; }
    .section { margin-bottom: 25px; }
    .section-title { font-size: 16px; font-weight: bold; color: ${primary}; margin-bottom: 15px; text-transform: uppercase; }
    .section-title-white { font-size: 14px; font-weight: bold; color: white; margin-bottom: 15px; text-transform: uppercase; }
    .skill-bar { margin-bottom: 12px; }
    .skill-name { font-size: 10px; margin-bottom: 4px; }
    .skill-progress { height: 8px; background: rgba(255,255,255,0.3); border-radius: 4px; overflow: hidden; }
    .skill-fill { height: 100%; background: white; border-radius: 4px; }
    .about-text { font-size: 11px; color: #555; line-height: 1.6; margin-bottom: 15px; }
    .experience-item { margin-bottom: 20px; padding-bottom: 15px; border-bottom: 1px solid #e0e0e0; }
    .experience-period { color: ${primary}; font-size: 10px; font-weight: bold; margin-bottom: 5px; }
    .experience-text { font-size: 11px; color: #666; line-height: 1.5; }
    .education-item { margin-bottom: 15px; }
    .education-period { color: ${primary}; font-size: 10px; font-weight: bold; }
    .education-title { font-size: 11px; font-weight: bold; margin: 3px 0; }
    .education-text { font-size: 10px; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <div class="left-panel">
      <div class="photo-circle"></div>
      <h1 class="name">${data.basics.fullName.split(' ')[0]}<br/>${data.basics.fullName.split(' ')[1] || ''}</h1>
      <p class="title">Designer</p>
      
      <div style="margin-bottom: 25px;">
        <div class="contact-item">
          <div class="contact-icon">
            <svg viewBox="0 0 24 24"><path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5c-1.38 0-2.5-1.12-2.5-2.5s1.12-2.5 2.5-2.5 2.5 1.12 2.5 2.5-1.12 2.5-2.5 2.5z"/></svg>
          </div>
          <span>${data.basics.location}</span>
        </div>
        <div class="contact-item">
          <div class="contact-icon">
            <svg viewBox="0 0 24 24"><path d="M6.62 10.79c1.44 2.83 3.76 5.14 6.59 6.59l2.2-2.2c.27-.27.67-.36 1.02-.24 1.12.37 2.33.57 3.57.57.55 0 1 .45 1 1V20c0 .55-.45 1-1 1-9.39 0-17-7.61-17-17 0-.55.45-1 1-1h3.5c.55 0 1 .45 1 1 0 1.25.2 2.45.57 3.57.11.35.03.74-.25 1.02l-2.2 2.2z"/></svg>
          </div>
          <span>${data.basics.phone}</span>
        </div>
        <div class="contact-item">
          <div class="contact-icon">
            <svg viewBox="0 0 24 24"><path d="M20 4H4c-1.1 0-1.99.9-1.99 2L2 18c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z"/></svg>
          </div>
          <span>${data.basics.email}</span>
        </div>
      </div>
      
      <div class="section">
        <div class="section-title-white">SKILL'S</div>
        ${data.skills.slice(0, 5).map(skill => `
          <div class="skill-bar">
            <div class="skill-name">${skill}</div>
            <div class="skill-progress">
              <div class="skill-fill" style="width: ${Math.floor(Math.random() * 30) + 70}%"></div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    
    <div class="main-content">
      <div class="section">
        <div class="section-title">ABOUT US</div>
        <p class="about-text">${data.basics.summary || 'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Perspiciatis illo fugit officia distinctio culpa officia totam atque exercitationem inventore repudiandae.'}</p>
      </div>
      
      <div class="section">
        <div class="section-title">WORK EXPERIENCE</div>
        ${data.experience.map((exp, index) => `
          <div class="experience-item">
            <div class="experience-period">${getExperiencePeriod(exp, index)}</div>
            ${getExperienceTitle(exp) ? `<div style="font-weight: bold; margin-bottom: 5px;">${getExperienceTitle(exp)}</div>` : ''}
            <div class="experience-text">${getExperienceText(exp)}</div>
          </div>
        `).join('')}
      </div>
      
      <div class="section">
        <div class="section-title">EDUCATION</div>
        ${data.education && data.education.length > 0 ? data.education.map(edu => `
          <div class="education-item">
            <div class="education-period">${edu.date || ''}</div>
            <div class="education-title">${edu.degree || ''} ${edu.field ? `(${edu.field})` : ''} ${edu.institution ? `- ${edu.institution}` : ''}</div>
            ${edu.description ? `<div class="education-text">${edu.description}</div>` : ''}
          </div>
        `).join('') : `
          <div class="education-item">
            <div class="education-text">No education data available</div>
          </div>
        `}
      </div>
    </div>
  </div>
</body>
</html>
  `;
};

export const generateJonathanDoeHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const primary = theme.primaryColor || '#2c3e50';
  const text = theme.textColor || '#2c3e50';
  const background = theme.backgroundColor || '#f8f8f8';
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 40px; }
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: 'Georgia', serif; font-size: 12px; line-height: 1.7; color: ${text}; background: ${background}; }
    .container { width: 210mm; min-height: 297mm; background: white; padding: 40px 50px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 30px; padding-bottom: 20px; border-bottom: 1px solid #ddd; }
    .name { font-size: 32px; font-weight: normal; letter-spacing: 3px; margin-bottom: 5px; }
    .subtitle { font-size: 11px; font-style: italic; color: #555; letter-spacing: 2px; }
    .download-btn { background: ${primary}; color: white; padding: 8px 16px; font-size: 10px; border: none; cursor: pointer; }
    .contact { font-size: 10px; text-align: right; }
    .contact-line { margin-bottom: 3px; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 13px; font-style: italic; color: ${primary}; margin-bottom: 12px; padding-bottom: 5px; border-bottom: 1px solid ${primary}; }
    .profile-text { font-size: 11px; line-height: 1.6; color: #555; font-style: italic; }
    .skills-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 15px; margin-bottom: 20px; }
    .skill-category { }
    .skill-category-title { font-size: 11px; font-weight: bold; margin-bottom: 5px; }
    .skill-list { font-size: 10px; color: #555; line-height: 1.5; }
    .experience-item { margin-bottom: 20px; }
    .experience-header { display: flex; justify-content: space-between; margin-bottom: 8px; }
    .experience-company { font-size: 12px; font-weight: bold; }
    .experience-period { font-size: 10px; color: #777; }
    .experience-title { font-size: 11px; font-style: italic; margin-bottom: 5px; }
    .experience-text { font-size: 10px; color: #555; line-height: 1.6; font-style: italic; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <h1 class="name">${data.basics.fullName.toUpperCase()}</h1>
        
      </div>
      <div>
        <div class="contact">
          <div class="contact-line">${data.basics.email}</div>
          <div class="contact-line">${data.basics.phone}</div>
        </div>
      </div>
    </div>
    
    <div class="section">
      <div class="section-title">Profile</div>
      <p class="profile-text">${data.basics.summary || 'Progressively evolve cross-platform ideas before impactful infomediaries. Energistically visualize tactical initiatives before cross-media catalysts for change.'}</p>
    </div>
    
    <div class="section">
      <div class="section-title">Skills</div>
      <div class="skills-grid">
        <div class="skill-category">
          <div class="skill-category-title">Web Design</div>
          <div class="skill-list">
            ${data.skills.slice(0, 3).join('<br/>')}
          </div>
        </div>
        <div class="skill-category">
          <div class="skill-category-title">Interface Design</div>
          <div class="skill-list">
            ${data.skills.slice(3, 6).join('<br/>')}
          </div>
        </div>
        <div class="skill-category">
          <div class="skill-category-title">Project Direction</div>
          <div class="skill-list">
            ${data.skills.slice(6, 9).join('<br/>')}
          </div>
        </div>
      </div>
    </div>
    
    <div class="section">
      <div class="section-title">Experience</div>
      ${data.experience.map((exp, index) => `
        <div class="experience-item">
          <div class="experience-header">
            <div class="experience-company">${typeof exp === 'string' ? '' : (exp.company || '')}</div>
            <div class="experience-period">${getExperiencePeriod(exp, index)}</div>
          </div>
          <div class="experience-title">${typeof exp === 'string' ? '' : (exp.position || '')}</div>
          <div class="experience-text">${getExperienceText(exp)}</div>
        </div>
      `).join('')}
    </div>
    
    ${data.education && data.education.length > 0 ? `
    <div class="section">
      <div class="section-title">Education</div>
      ${data.education.map(edu => `
        <div class="experience-item">
          <div class="experience-header">
            <div class="experience-company">${edu.institution || ''}</div>
            <div class="experience-period">${edu.date || ''}</div>
          </div>
          <div class="experience-title">${edu.degree || ''} ${edu.field ? `in ${edu.field}` : ''}</div>
          ${edu.description ? `<p class="experience-text">${edu.description}</p>` : ''}
        </div>
      `).join('')}
    </div>
    ` : ''}
  </div>
</body>
</html>
  `;
};

const renderContactBar = (data: ResumeData, color: string) => `
  <div class="contact-bar">
    <span>${data.basics.location}</span>
    <span>${data.basics.email}</span>
    <span>${data.basics.phone}</span>
  </div>
`;

const renderHeadline = (data: ResumeData) => data.basics.headline || 'Professional Resume';

const renderSidebarLinks = (data: ResumeData, sectionClass = 'sidebar-chip') => `
  <div class="sidebar-block">
    <div class="sidebar-title">Links</div>
    ${((data.links && data.links.length > 0 ? data.links : [data.basicsWebsite || data.basics.website || 'Portfolio']))
      .map(link => `<div class="${sectionClass}">${link}</div>`).join('')}
  </div>
`;

const renderLanguages = (data: ResumeData, sectionClass = 'sidebar-chip') => `
  <div class="sidebar-block">
    <div class="sidebar-title">Languages</div>
    ${((data.languages && data.languages.length > 0 ? data.languages : ['English', 'Hindi', 'Communication']))
      .map(item => `<div class="${sectionClass}">${item}</div>`).join('')}
  </div>
`;

const renderProjectsSummary = (data: ResumeData) => {
  if (data.projects && data.projects.length > 0) {
    return data.projects
      .slice(0, 3)
      .map(project => `
        <div style="margin-bottom: 12px;">
          <div style="font-weight: 700; margin-bottom: 4px;">${project.name || 'Project'}</div>
          <div>${project.description || project.date || ''}</div>
        </div>
      `)
      .join('');
  }

  if (Array.isArray(data.education) && data.education.length > 0) {
    return `<div>${data.education[0].institution || ''}</div>`;
  }

  return '<div>Cloud Resume Platform</div>';
};

const renderExperienceBlocks = (data: ResumeData, primary: string, text: string) =>
  data.experience.map((exp, index) => `
    <div class="experience-row">
      <div class="experience-copy">
        ${getExperienceTitle(exp) ? `<div class="experience-title">${getExperienceTitle(exp)}</div>` : ''}
        ${typeof exp !== 'string' && exp.company ? `<div class="experience-company">${exp.company}</div>` : ''}
        <div class="experience-text">${getExperienceText(exp)}</div>
      </div>
      <div class="experience-date">${getExperiencePeriod(exp, index)}</div>
    </div>
  `).join('');

export const generateTempFamilyOneHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background, surface, muted } = getThemePalette(theme);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; }
    .hero { background: ${darken(primary, 0.35)}; color: white; padding: 40px 38px 52px; }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 12px; }
    .role { font-size: 18px; }
    .contact-bar {
      margin: 20px 38px 0;
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      color: ${text};
      font-size: 11px;
    }
    .content { display: grid; grid-template-columns: 28% 1fr; gap: 24px; padding: 26px 38px 38px; }
    .sidebar-title {
      background: ${surface};
      color: ${text};
      font-size: 15px;
      font-weight: 700;
      padding: 10px 14px;
      border-radius: 14px;
      margin-bottom: 10px;
    }
    .sidebar-block { margin-bottom: 24px; }
    .meter-label { font-size: 11px; margin-bottom: 4px; }
    .meter {
      height: 10px;
      background: ${muted};
      border-radius: 999px;
      overflow: hidden;
      margin-bottom: 10px;
    }
    .meter-fill { height: 100%; background: ${primary}; }
    .section { margin-bottom: 24px; }
    .section-title {
      font-size: 19px;
      font-weight: 700;
      color: ${text};
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 4px solid ${primary};
      width: 220px;
    }
    .summary { font-size: 12px; line-height: 1.5; max-width: 92%; }
    .experience-row { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 20px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div class="name">${data.basics.fullName}</div>
      <div class="role">${renderHeadline(data)}</div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div>
        <div class="sidebar-block">
          <div class="sidebar-title">Skills</div>
          ${data.skills.slice(0, 5).map((skill, index) => `
            <div class="meter-label">${skill}</div>
            <div class="meter"><div class="meter-fill" style="width:${60 + (index % 3) * 15}%"></div></div>
          `).join('')}
        </div>
        <div class="sidebar-block">
          <div class="sidebar-title">Languages</div>
          ${((data.languages && data.languages.length > 0 ? data.languages : ['English', 'Hindi', 'Communication'])).map((item, index) => `
            <div class="meter-label">${item}</div>
            <div class="meter"><div class="meter-fill" style="width:${55 + (index % 3) * 17}%"></div></div>
          `).join('')}
        </div>
        ${renderSidebarLinks(data, 'meter-label')}
      </div>
      <div>
        <div class="section">
          <div class="section-title">Summary</div>
          <div class="summary">${data.basics.summary || ''}</div>
        </div>
        <div class="section">
          <div class="section-title">Experience</div>
          ${renderExperienceBlocks(data, primary, text)}
        </div>
        <div class="section">
          <div class="section-title">Projects</div>
          <div class="summary">${renderProjectsSummary(data)}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateTempFamilyTwoHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background, surface, border } = getThemePalette(theme);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; padding: 28px 34px 36px; }
    .hero { background: ${darken(primary, 0.38)}; color: white; border-radius: 28px; padding: 28px 34px 34px; margin-bottom: 12px; }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 10px; }
    .role { font-size: 18px; }
    .contact-bar {
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      font-size: 11px;
      margin-bottom: 18px;
    }
    .content { display: grid; grid-template-columns: 1fr 28%; gap: 26px; }
    .pill-title {
      display: inline-block;
      background: ${darken(primary, 0.38)};
      color: white;
      padding: 8px 16px;
      border-radius: 18px;
      font-size: 17px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .section { margin-bottom: 28px; }
    .summary { font-size: 12px; line-height: 1.5; }
    .experience-row { display: flex; justify-content: space-between; gap: 22px; margin-bottom: 22px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
    .sidebar-card { margin-bottom: 16px; }
    .sidebar-title {
      background: ${surface};
      color: ${text};
      border-radius: 16px;
      padding: 10px 14px;
      font-weight: 700;
      font-size: 16px;
      margin-bottom: 10px;
    }
    .sidebar-chip {
      border: 1.5px solid ${primary};
      border-radius: 18px;
      padding: 7px 12px;
      margin-bottom: 10px;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div class="name">${data.basics.fullName}</div>
      <div class="role">${renderHeadline(data)}</div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div>
        <div class="section">
          <div class="pill-title">Summary</div>
          <div class="summary">${data.basics.summary || ''}</div>
        </div>
        <div class="section">
          <div class="pill-title">Experience</div>
          ${renderExperienceBlocks(data, primary, text)}
        </div>
        <div class="section">
          <div class="pill-title">Projects</div>
          <div class="summary">${renderProjectsSummary(data)}</div>
        </div>
      </div>
      <div>
        <div class="sidebar-card">
          <div class="sidebar-title">Skills</div>
          ${data.skills.slice(0, 4).map(skill => `<div class="sidebar-chip">${skill}</div>`).join('')}
        </div>
        ${renderLanguages(data, 'sidebar-chip')}
        ${renderSidebarLinks(data, 'sidebar-chip')}
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateTempFamilyThreeHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background } = getThemePalette(theme);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; }
    .hero { background: ${darken(primary, 0.4)}; color: white; padding: 40px 38px 52px; }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 12px; }
    .role { font-size: 18px; }
    .contact-bar {
      margin: 20px 38px 0;
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      font-size: 11px;
    }
    .content { padding: 26px 38px 38px; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 19px; font-weight: 700; color: ${text}; margin-bottom: 18px; }
    .summary { font-size: 12px; line-height: 1.5; max-width: 92%; }
    .experience-row { display: flex; justify-content: space-between; gap: 22px; margin-bottom: 28px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div class="name">${data.basics.fullName}</div>
      <div class="role">${renderHeadline(data)}</div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div class="section">
        <div class="section-title">Summary</div>
        <div class="summary">${data.basics.summary || ''}</div>
      </div>
      <div class="section">
        <div class="section-title">Experience</div>
        ${renderExperienceBlocks(data, primary, text)}
      </div>
      <div class="section">
        <div class="section-title">Projects</div>
        <div class="summary">${renderProjectsSummary(data)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateTempFamilyFourHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background } = getThemePalette(theme);
  const hero = darken(primary, 0.42);
  const photo = lighten(primary, 0.35);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; padding: 28px 34px 36px; }
    .hero {
      background: ${hero};
      color: white;
      border-radius: 28px;
      padding: 28px 28px 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 10px; }
    .role { font-size: 18px; }
    .photo-box { width: 190px; height: 132px; border-radius: 24px; background: ${photo}; }
    .contact-bar {
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      font-size: 11px;
      margin-bottom: 18px;
    }
    .content { padding: 10px 4px 0; }
    .section { margin-bottom: 30px; }
    .section-title { font-size: 19px; font-weight: 700; color: ${text}; margin-bottom: 18px; }
    .summary { font-size: 12px; line-height: 1.5; max-width: 92%; }
    .experience-row { display: flex; justify-content: space-between; gap: 22px; margin-bottom: 28px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div>
        <div class="name">${data.basics.fullName}</div>
        <div class="role">${renderHeadline(data)}</div>
      </div>
      <div class="photo-box"></div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div class="section">
        <div class="section-title">Summary</div>
        <div class="summary">${data.basics.summary || ''}</div>
      </div>
      <div class="section">
        <div class="section-title">Experience</div>
        ${renderExperienceBlocks(data, primary, text)}
      </div>
      <div class="section">
        <div class="section-title">Projects</div>
        <div class="summary">${renderProjectsSummary(data)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateTempFamilyFiveHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background, surface } = getThemePalette(theme);
  const hero = darken(primary, 0.42);
  const photo = lighten(primary, 0.35);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; padding: 28px 34px 36px; }
    .hero {
      background: ${hero};
      color: white;
      border-radius: 28px;
      padding: 28px 28px 30px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 12px;
    }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 10px; }
    .role { font-size: 18px; }
    .photo-box { width: 190px; height: 132px; border-radius: 24px; background: ${photo}; }
    .contact-bar {
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      font-size: 11px;
      margin-bottom: 18px;
    }
    .content { display: grid; grid-template-columns: 1fr 28%; gap: 26px; }
    .pill-title {
      display: inline-block;
      background: ${hero};
      color: white;
      padding: 8px 16px;
      border-radius: 18px;
      font-size: 17px;
      font-weight: 700;
      margin-bottom: 12px;
    }
    .section { margin-bottom: 28px; }
    .summary { font-size: 12px; line-height: 1.5; }
    .experience-row { display: flex; justify-content: space-between; gap: 22px; margin-bottom: 22px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
    .sidebar-card { margin-bottom: 16px; }
    .sidebar-title {
      background: ${surface};
      color: ${text};
      border-radius: 16px;
      padding: 10px 14px;
      font-weight: 700;
      font-size: 16px;
      margin-bottom: 10px;
    }
    .sidebar-chip {
      border: 1.5px solid ${primary};
      border-radius: 18px;
      padding: 7px 12px;
      margin-bottom: 10px;
      font-size: 11px;
    }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div>
        <div class="name">${data.basics.fullName}</div>
        <div class="role">${renderHeadline(data)}</div>
      </div>
      <div class="photo-box"></div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div>
        <div class="section">
          <div class="pill-title">Summary</div>
          <div class="summary">${data.basics.summary || ''}</div>
        </div>
        <div class="section">
          <div class="pill-title">Experience</div>
          ${renderExperienceBlocks(data, primary, text)}
        </div>
        <div class="section">
          <div class="pill-title">Projects</div>
          <div class="summary">${renderProjectsSummary(data)}</div>
        </div>
      </div>
      <div>
        <div class="sidebar-card">
          <div class="sidebar-title">Skills</div>
          ${data.skills.slice(0, 4).map(skill => `<div class="sidebar-chip">${skill}</div>`).join('')}
        </div>
        ${renderLanguages(data, 'sidebar-chip')}
        ${renderSidebarLinks(data, 'sidebar-chip')}
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateTempFamilySixHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background } = getThemePalette(theme);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; }
    .hero { background: ${darken(primary, 0.45)}; color: white; padding: 40px 38px 52px; }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 12px; }
    .role { font-size: 18px; }
    .contact-bar {
      margin: 20px 38px 0;
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      font-size: 11px;
    }
    .content { padding: 26px 38px 38px; }
    .section { margin-bottom: 30px; }
    .section-title {
      font-size: 19px;
      font-weight: 700;
      color: ${text};
      margin-bottom: 12px;
      padding-bottom: 8px;
      border-bottom: 4px solid ${primary};
      width: 220px;
    }
    .summary { font-size: 12px; line-height: 1.5; max-width: 92%; }
    .experience-row { display: flex; justify-content: space-between; gap: 22px; margin-bottom: 28px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div class="name">${data.basics.fullName}</div>
      <div class="role">${renderHeadline(data)}</div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div class="section">
        <div class="section-title">Summary</div>
        <div class="summary">${data.basics.summary || ''}</div>
      </div>
      <div class="section">
        <div class="section-title">Experience</div>
        ${renderExperienceBlocks(data, primary, text)}
      </div>
      <div class="section">
        <div class="section-title">Projects</div>
        <div class="summary">${renderProjectsSummary(data)}</div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateTempFamilySevenHTML = (data: ResumeData, theme: ResumeTheme = {}): string => {
  const { primary, text, background, surface } = getThemePalette(theme);
  const hero = darken(primary, 0.36);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    @page { margin: 24px; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: Arial, sans-serif; color: ${text}; background: ${background}; }
    .page { min-height: 297mm; background: ${background}; }
    .hero { background: ${hero}; color: white; padding: 40px 38px 30px; }
    .hero-box {
      border: 2px solid white;
      border-radius: 26px;
      padding: 16px 18px 28px;
    }
    .name { font-size: 34px; font-weight: 700; margin-bottom: 12px; }
    .role { font-size: 18px; }
    .contact-bar {
      margin: 20px 38px 0;
      background: #fff;
      border-radius: 18px;
      padding: 14px 22px;
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      color: ${text};
      font-size: 11px;
    }
    .content { display: grid; grid-template-columns: 28% 1fr; gap: 24px; padding: 26px 38px 38px; }
    .sidebar-title {
      background: ${surface};
      color: ${text};
      font-size: 15px;
      font-weight: 700;
      padding: 10px 14px;
      border-radius: 14px;
      margin-bottom: 10px;
    }
    .sidebar-block { margin-bottom: 24px; }
    .sidebar-chip {
      border: 1.5px solid ${primary};
      border-radius: 18px;
      padding: 7px 12px;
      margin-bottom: 10px;
      font-size: 11px;
    }
    .section { margin-bottom: 24px; }
    .section-title {
      font-size: 19px;
      font-weight: 700;
      color: ${text};
      margin-bottom: 12px;
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .section-title::before {
      content: '';
      width: 4px;
      height: 34px;
      border-radius: 999px;
      background: ${primary};
      display: inline-block;
    }
    .summary { font-size: 12px; line-height: 1.5; max-width: 92%; }
    .experience-row { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 20px; }
    .experience-title { font-weight: 700; font-size: 13px; }
    .experience-company { color: ${primary}; font-size: 12px; margin-bottom: 6px; }
    .experience-text { font-size: 11px; line-height: 1.35; }
    .experience-date { color: ${primary}; font-size: 11px; white-space: nowrap; padding-top: 2px; }
  </style>
</head>
<body>
  <div class="page">
    <div class="hero">
      <div class="hero-box">
        <div class="name">${data.basics.fullName}</div>
        <div class="role">${renderHeadline(data)}</div>
      </div>
    </div>
    ${renderContactBar(data, primary)}
    <div class="content">
      <div>
        <div class="sidebar-block">
          <div class="sidebar-title">Skills</div>
          ${data.skills.slice(0, 5).map(skill => `<div class="sidebar-chip">${skill}</div>`).join('')}
        </div>
        ${renderLanguages(data, 'sidebar-chip')}
        ${renderSidebarLinks(data, 'sidebar-chip')}
      </div>
      <div>
        <div class="section">
          <div class="section-title">Summary</div>
          <div class="summary">${data.basics.summary || ''}</div>
        </div>
        <div class="section">
          <div class="section-title">Experience</div>
          ${renderExperienceBlocks(data, primary, text)}
        </div>
        <div class="section">
          <div class="section-title">Projects</div>
          <div class="summary">${renderProjectsSummary(data)}</div>
        </div>
      </div>
    </div>
  </div>
</body>
</html>`;
};

export const generateResumeHTML = (templateId: string, data: ResumeData, theme: ResumeTheme = {}): string => {
  switch (templateId) {
    case 'thiago-braga':
    case 'temp4':
    case 'temp10':
    case 'temp16':
    case 'temp22':
    case 'temp28':
      return generateTempFamilyOneHTML(data, theme);
    case 'stephen-colbert':
    case 'temp5':
    case 'temp11':
    case 'temp17':
    case 'temp23':
    case 'temp29':
      return generateTempFamilyTwoHTML(data, theme);
    case 'jonathan-doe':
    case 'temp6':
      return generateTempFamilyThreeHTML(data, theme);
    case 'temp7':
    case 'temp13':
    case 'temp19':
    case 'temp25':
    case 'temp31':
      return generateTempFamilyFourHTML(data, theme);
    case 'temp8':
    case 'temp14':
    case 'temp20':
    case 'temp26':
    case 'temp32':
      return generateTempFamilyFiveHTML(data, theme);
    case 'temp9':
    case 'temp15':
    case 'temp21':
    case 'temp27':
    case 'temp33':
      return generateTempFamilySixHTML(data, theme);
    case 'temp12':
    case 'temp18':
    case 'temp24':
    case 'temp30':
      return generateTempFamilySevenHTML(data, theme);
    default:
      return generateThiagoBragaHTML(data, theme);
  }
};
