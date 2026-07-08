import React from 'react';
import {View, Text, StyleSheet, ScrollView, Image} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {ResumeData} from '../../types';
import {ResumeTemplate} from '../../constants/templates';
import {SPACING, FONT_SIZES, BORDER_RADIUS} from '../../constants/theme';

interface ResumePreviewProps {
  data: ResumeData;
  template: ResumeTemplate;
  customColor?: string;
  customFont?: string;
  scale?: number;
}

const profileImage = require('../../assets/profile_static.png');

const ResumePreview: React.FC<ResumePreviewProps> = ({
  data,
  template,
  customColor,
  customFont,
  scale = 1,
}) => {
  const primaryColor = customColor || template.primaryColor;
  const fontFamily = customFont || template.fontFamily;
  const accentColor = template.accentColor;
  
  // Helper to extract picture URL from either string or object format
  const getPictureUri = (picture: any): string => {
    if (!picture) return '';
    if (typeof picture === 'string') return picture;
    if (typeof picture === 'object' && picture.url) return picture.url;
    return '';
  };
  
  // create a lighter variant of accentColor for two-tone sidebars/content bands
  const shadeColor = (hex: string, percent: number) => {
    try {
      const h = hex.replace('#', '');
      const r = parseInt(h.substring(0, 2), 16);
      const g = parseInt(h.substring(2, 4), 16);
      const b = parseInt(h.substring(4, 6), 16);
      const nr = Math.round(r + (255 - r) * percent);
      const ng = Math.round(g + (255 - g) * percent);
      const nb = Math.round(b + (255 - b) * percent);
      const toHex = (v: number) => v.toString(16).padStart(2, '0');
      return `#${toHex(nr)}${toHex(ng)}${toHex(nb)}`;
    } catch (e) {
      return hex;
    }
  };
  const lighterAccent = shadeColor(accentColor, 0.75);
  // Format bullet points (declare early so templates can use it before return)
  const formatDescription = (description: string) => {
    if (!description) return null;
    return description.split('\n').map((line, index) => (
      <Text key={index} style={[styles.bulletPoint, {color: template.textColor, fontFamily}]}>
        {line.trim().startsWith('•') ? line : '• ' + line}
      </Text>
    ));
  };
  // Helper to strip HTML tags for display in various templates
  const stripHtml = (html: string) => {
    if (!html) return '';
    return html
      .replace(/<\/li>/gi, '\n')
      .replace(/<li[^>]*>/gi, '• ')
      .replace(/<\/p>/gi, '\n')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/\n+/g, '\n')
      .trim();
  };
  
  // PIKACHU TEMPLATE - Sidebar on Left, Content on Right with Header Box
  if (template.id === 'pikachu') {
    const pictureUri = getPictureUri(data.basics.picture);
    
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.pikachuPage, {transform: [{scale}], backgroundColor: 'white'}]}>
             <View style={styles.pikachuContainer}>
                {/* SIDEBAR LEFT */}
                <View style={styles.pikachuSidebar}>
                    {/* Picture */}
                    <View style={styles.pikachuPhotoContainer}>
                      <Image 
                        source={pictureUri ? {uri: pictureUri} : profileImage} 
                        style={styles.pikachuPhoto} 
                        resizeMode="cover" 
                      />
                    </View>

                    {/* Profiles */}
                   {data.basics.profiles && data.basics.profiles.length > 0 ? (
                        <View style={styles.pikachuSidebarSection}>
                             <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Profiles</Text>
                             {data.basics.profiles.map((p, i) => (
                                 <View key={i} style={styles.pikachuProfileItem}>
                                     <Text style={[styles.pikachuProfileLink, {color: primaryColor, fontFamily}]}>{p.network === 'LinkedIn' ? '🔗' : '🌐'} {p.username}</Text>
                                 </View>
                             ))}
                        </View>
                   ) : null}

                    {/* Skills */}
                    {data.skills && data.skills.length > 0 ? (
                        <View style={styles.pikachuSidebarSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Skills</Text>
                            {data.skills.map((skill, i) => (
                                <View key={i} style={styles.pikachuSkillItem}>
                                    <Text style={[styles.pikachuSkillName, {fontFamily}]}>{skill.name}</Text>
                                    {skill.level ? <Text style={[styles.pikachuSkillDesc, {fontFamily}]}>{skill.level}</Text> : null}
                                    {skill.keywords && skill.keywords.length > 0 ? (
                                        <Text style={[styles.pikachuSkillDesc, {marginTop: 2, fontFamily}]}>{skill.keywords.slice(0, 4).join(', ')}</Text>
                                    ) : null}
                                </View>
                            ))}
                        </View>
                    ): null}
                    
                     {/* Certifications */}
                     {data.certifications && data.certifications.length > 0 ? (
                        <View style={styles.pikachuSidebarSection}>
                             <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Certifications</Text>
                             {data.certifications.map((cert, i) => (
                                 <View key={i} style={styles.pikachuSkillItem}>
                                     <Text style={[styles.pikachuSkillName, {fontFamily}]}>{cert.name}</Text>
                                     <Text style={[styles.pikachuSkillDesc, {fontFamily}]}>{cert.issuer}</Text>
                                     {cert.date ? <Text style={[styles.pikachuSkillDesc, {fontSize: 10, fontFamily}]}>{cert.date}</Text> : null}
                                 </View>
                             ))}
                        </View>
                    ): null}
                    
                    {/* Languages */}
                    {data.languages && data.languages.length > 0 ? (
                        <View style={styles.pikachuSidebarSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Languages</Text>
                            {data.languages.map((lang, i) => {
                                const name = typeof lang === 'string' ? lang : lang.name;
                                const desc = typeof lang === 'string' ? '' : lang.description;
                                return (
                                    <View key={i} style={styles.pikachuSkillItem}>
                                        <Text style={[styles.pikachuSkillName, {fontFamily}]}>{name}</Text>
                                        {desc ? <Text style={[styles.pikachuSkillDesc, {fontFamily}]}>{desc}</Text> : null}
                                    </View>
                                )
                            })}
                        </View>
                    ) : null}

                    {/* Interests */}
                    {data.interests && data.interests.length > 0 ? (
                        <View style={styles.pikachuSidebarSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Interests</Text>
                            {data.interests.map((int, i) => (
                                <View key={i} style={styles.pikachuSkillItem}>
                                    <Text style={[styles.pikachuSkillName, {fontFamily}]}>{int.name}</Text>
                                    {int.keywords ? <Text style={[styles.pikachuSkillDesc, {fontFamily}]}>{int.keywords.join(', ')}</Text> : null}
                                </View>
                            ))}
                        </View>
                    ): null}
                </View>

                {/* MAIN CONTENT RIGHT */}
                <View style={styles.pikachuMain}>
                    {/* HEADER BOX */}
                    <View style={[styles.pikachuHeaderBox, {backgroundColor: primaryColor}]}>
                        <Text style={[styles.pikachuHeaderName, {fontFamily}]}>{data.basics.fullName}</Text>
                        <Text style={[styles.pikachuHeaderHeadline, {fontFamily}]}>{data.basics.headline}</Text>
                        
                        <View style={styles.pikachuHeaderDivider} />
                        
                        <View style={styles.pikachuContactRow}>
                             {data.basics.location ? (
                                 <View style={styles.pikachuContactItem}>
                                     <Text style={styles.pikachuContactIcon}>📍</Text>
                                     <Text style={[styles.pikachuContactText, {fontFamily}]}>{data.basics.location}</Text>
                                 </View>
                             ) : null}
                             {data.basics.phone ? (
                                 <View style={styles.pikachuContactItem}>
                                     <Text style={styles.pikachuContactIcon}>📞</Text>
                                     <Text style={[styles.pikachuContactText, {fontFamily}]}>{data.basics.phone}</Text>
                                 </View>
                             ) : null}
                              {data.basics.email ? (
                                 <View style={styles.pikachuContactItem}>
                                     <Text style={styles.pikachuContactIcon}>📧</Text>
                                     <Text style={[styles.pikachuContactText, {fontFamily}]}>{data.basics.email}</Text>
                                 </View>
                             ) : null}
                              {data.basics.website ? (
                                 <View style={styles.pikachuContactItem}>
                                     <Text style={styles.pikachuContactIcon}>🔗</Text>
                                     <Text style={[styles.pikachuContactText, {fontFamily}]}>{data.basics.website}</Text>
                                 </View>
                             ) : null}
                        </View>
                    </View>

                    {/* Summary */}
                    {data.basics.summary ? (
                         <View style={styles.pikachuSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Summary</Text>
                            <Text style={[styles.pikachuBodyText, {fontFamily}]}>{data.basics.summary}</Text>
                         </View>
                    ) : null}
                    
                    {/* Experience */}
                     {data.experience.length > 0 ? (
                         <View style={styles.pikachuSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Experience</Text>
                            {data.experience.map((exp, i) => (
                                <View key={i} style={styles.pikachuExperienceItem}>
                                    <View style={styles.pikachuItemLeft}>
                                        <Text style={[styles.pikachuItemTitle, {fontFamily}]}>{exp.company}</Text>
                                        <Text style={[styles.pikachuItemSubtitle, {fontFamily}]}>{exp.position}</Text>
                                        <View style={styles.pikachuItemDesc}>
                                             {formatDescription(exp.description)}
                                        </View>
                                    </View>
                                    <View style={styles.pikachuItemRight}>
                                         <Text style={[styles.pikachuItemDate, {fontFamily}]}>{exp.startDate} - {exp.current ? 'Present' : exp.endDate}</Text>
                                         <Text style={[styles.pikachuItemLocation, {fontFamily}]}>{exp.location}</Text>
                                    </View>
                                </View>
                            ))}
                         </View>
                     ) : null}

                     {/* Education */}
                     {data.education.length > 0 ? (
                         <View style={styles.pikachuSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Education</Text>
                            {data.education.map((edu, i) => (
                                <View key={i} style={styles.pikachuExperienceItem}>
                                    <View style={styles.pikachuItemLeft}>
                                        <Text style={[styles.pikachuItemTitle, {fontFamily}]}>{edu.institution}</Text>
                                        <Text style={[styles.pikachuItemSubtitle, {fontFamily}]}>{edu.degree}, {edu.field}</Text>
                                        {edu.description ? <Text style={[styles.pikachuItemDescText, {fontFamily}]}>{edu.description}</Text> : null}
                                    </View>
                                    <View style={styles.pikachuItemRight}>
                                         <Text style={[styles.pikachuItemDate, {fontFamily}]}>{edu.startDate} - {edu.current ? 'Present' : edu.endDate}</Text>
                                         <Text style={[styles.pikachuItemLocation, {fontFamily}]}>{edu.location}</Text>
                                    </View>
                                </View>
                            ))}
                         </View>
                     ) : null}
                     
                     {/* Projects */}
                     {data.projects && data.projects.length > 0 ? (
                        <View style={styles.pikachuSection}>
                            <Text style={[styles.pikachuSectionTitle, {color: '#000', borderBottomColor: primaryColor}]}>Projects</Text>
                            {data.projects.slice(0, 3).map((proj, i) => (
                                <View key={i} style={styles.pikachuExperienceItem}>
                                    <View style={styles.pikachuItemLeft}>
                                        <Text style={[styles.pikachuItemTitle, {fontFamily}]}>{proj.name}</Text>
                                        {proj.role ? <Text style={[styles.pikachuItemSubtitle, {fontFamily}]}>{proj.role}</Text> : null}
                                        <Text style={[styles.pikachuItemDescText, {fontFamily}]}>{proj.description}</Text>
                                    </View>
                                    <View style={styles.pikachuItemRight}>
                                        {proj.dateRange ? <Text style={[styles.pikachuItemDate, {fontFamily}]}>{proj.dateRange}</Text> : null}
                                    </View>
                                </View>
                            ))}
                        </View>
                     ) : null}

                </View>
             </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // KAKUNA TEMPLATE - classic two-column resume with centered header (match thumbnail)
  if (template.id === 'kakuna') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.kakunaResume, {transform: [{scale}], backgroundColor: template.backgroundColor}]}>
            {/* Header */}
            <View style={styles.kakunaHeader}>
              <Image source={data.basics.picture ? {uri: String(data.basics.picture)} : profileImage} style={styles.kakunaHeaderAvatar} />
              <Text style={[styles.kakunaHeaderName, {color: template.textColor, fontFamily}]}>{data.basics.fullName}</Text>
              <Text style={[styles.kakunaHeaderTitle, {color: template.textColor, fontFamily}]}>{data.basics.headline}</Text>

              <View style={styles.kakunaContactRow}>
                <Text style={[styles.kakunaContactText, {color: template.textColor, fontFamily}]}>📍 {data.basics.location}</Text>
                <Text style={[styles.kakunaContactText, {color: template.textColor, fontFamily}]}>📞 {data.basics.phone}</Text>
                <Text style={[styles.kakunaContactText, {color: template.textColor, fontFamily}]}>📧 {data.basics.email}</Text>
                {data.basics.website ? (
                  <Text style={[styles.kakunaContactText, {color: template.textColor, fontFamily}]}>🌐 {data.basics.website}</Text>
                ) : null}
              </View>
            </View>

            {/* Header divider */}
            <View style={styles.kakunaHr} />

            {/* Summary */}
            {data.basics.summary ? (
              <View style={styles.kakunaSummaryRow}>
                <Text style={[styles.kakunaCenteredSectionTitle, {color: template.textColor, fontFamily}]}>Summary</Text>
                <Text style={[styles.kakunaBodyText, {color: template.textColor, fontFamily}]}>{data.basics.summary}</Text>
              </View>
            ) : null}

            {/* Body: 2 columns like thumbnail */}
            <View style={styles.kakunaTwoCol}>
              <View style={styles.kakunaCol}>
                <Text style={[styles.kakunaCenteredSectionTitle, {color: template.textColor, fontFamily}]}>Experience</Text>
                {data.experience.map((exp) => (
                  <View key={exp.id} style={styles.kakunaExpBlock}>
                    <Text style={[styles.kakunaCompany, {color: template.textColor, fontFamily}]}>{exp.company}</Text>
                    <Text style={[styles.kakunaRole, {color: template.textColor, fontFamily}]}>{exp.position}</Text>
                    <Text style={[styles.kakunaMeta, {color: template.textColor, fontFamily}]}>{exp.location}</Text>
                    <Text style={[styles.kakunaMeta, {color: template.textColor, fontFamily}]}>{exp.startDate} to {exp.current ? 'Present' : exp.endDate}</Text>
                    <View style={styles.kakunaBullets}>{formatDescription(exp.description)}</View>
                    {exp.website ? (
                      <Text style={[styles.kakunaLink, {color: primaryColor, fontFamily}]}>🔗 {exp.website}</Text>
                    ) : null}
                  </View>
                ))}
              </View>

              <View style={styles.kakunaCol}>
                <Text style={[styles.kakunaCenteredSectionTitle, {color: template.textColor, fontFamily}]}>Education</Text>
                {data.education.map((edu) => (
                  <View key={edu.id} style={styles.kakunaEduBlock}>
                    <Text style={[styles.kakunaCompany, {color: template.textColor, fontFamily}]}>{edu.institution}</Text>
                    <Text style={[styles.kakunaRole, {color: template.textColor, fontFamily}]}>{edu.degree}</Text>
                    {edu.field ? (
                      <Text style={[styles.kakunaMeta, {color: template.textColor, fontFamily}]}>{edu.field}</Text>
                    ) : null}
                    <Text style={[styles.kakunaMeta, {color: template.textColor, fontFamily}]}>{edu.startDate} to {edu.current ? 'Present' : edu.endDate}</Text>
                  </View>
                ))}

                {data.projects && data.projects.length > 0 ? (
                  <>
                    <View style={styles.kakunaHrThin} />
                    <Text style={[styles.kakunaCenteredSectionTitle, {color: template.textColor, fontFamily}]}>Projects</Text>
                    {data.projects.slice(0, 2).map((p) => (
                      <View key={p.id} style={styles.kakunaSmallBlock}>
                        <Text style={[styles.kakunaCompany, {color: template.textColor, fontFamily}]}>{p.name}</Text>
                        <Text style={[styles.kakunaBodyText, {color: template.textColor, fontFamily}]}>{p.description}</Text>
                      </View>
                    ))}
                  </>
                ) : null}
              </View>
            </View>

            {/* Bottom divider like page */}
            <View style={styles.kakunaHrThin} />

            {/* Certifications / Skills in 2 cols */}
            <View style={styles.kakunaBottomTwoCol}>
              <View style={styles.kakunaCol}>
                {data.certifications && data.certifications.length > 0 ? (
                  <>
                    <Text style={[styles.kakunaCenteredSectionTitle, {color: template.textColor, fontFamily}]}>Certifications</Text>
                    {data.certifications.map((c, idx) => (
                      <View key={idx} style={styles.kakunaSmallBlock}>
                        <Text style={[styles.kakunaCompany, {color: template.textColor, fontFamily}]}>{c.name}</Text>
                        <Text style={[styles.kakunaMeta, {color: template.textColor, fontFamily}]}>{c.issuer} {c.year ? `• ${c.year}` : ''}</Text>
                      </View>
                    ))}
                  </>
                ) : null}
              </View>
              <View style={styles.kakunaCol}>
                {data.skills && data.skills.length > 0 ? (
                  <>
                    <Text style={[styles.kakunaCenteredSectionTitle, {color: template.textColor, fontFamily}]}>Skills</Text>
                    <View style={styles.kakunaSkillsGrid}>
                      {data.skills.map((s) => (
                        <View key={s.id} style={styles.kakunaSkillRow}>
                          <Text style={[styles.kakunaSkillName, {color: template.textColor, fontFamily}]}>{s.name}</Text>
                          <Text style={[styles.kakunaMeta, {color: template.textColor, fontFamily}]}>{s.keywords?.slice(0, 5).join(', ')}</Text>
                        </View>
                      ))}
                    </View>
                  </>
                ) : null}
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  

  // RHYHORN TEMPLATE - Full single-column layout with photo header
  if (template.id === 'rhyhorn') {
    // Helper to strip HTML tags for display
    const stripHtml = (html: string) => {
      if (!html) return '';
      return html
        .replace(/<\/li>/gi, '\n')
        .replace(/<li[^>]*>/gi, '• ')
        .replace(/<\/p>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/g, ' ')
        .replace(/\n+/g, '\n')
        .trim();
    };

    // Format description with bullets
    const formatRhyhornDescription = (description: string) => {
      if (!description) return null;
      const lines = stripHtml(description).split('\n').filter(line => line.trim());
      return lines.map((line, index) => (
        <Text key={index} style={[styles.rhyhornBulletText, {color: template.textColor, fontFamily}]}>
          {line.trim().startsWith('•') ? line.trim() : `• ${line.trim()}`}
        </Text>
      ));
    };

    // Build section order from saved layout (main column first, then sidebar),
    // falling back to a sensible default if no layout has been saved yet.
    const defaultRhyhornOrder = ['summary','experience','education','projects','certifications','skills','references','languages','volunteer','awards','publications','interests'];
    const layoutPage = data.layout?.[0];
    const layoutSections = layoutPage
      ? [...(layoutPage[0] || []), ...(layoutPage[1] || [])].filter(
          s => s !== 'basics' && s !== 'profiles',
        )
      : defaultRhyhornOrder;
    // Append any default sections not explicitly placed in the layout
    const rhyhornSectionOrder = [
      ...layoutSections,
      ...defaultRhyhornOrder.filter(s => !layoutSections.includes(s)),
    ];

    const rhyhornSectionMap: Record<string, React.ReactNode> = {
      summary: data.basics.summary ? (
        <View key="summary" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Summary</Text>
          <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{stripHtml(data.basics.summary)}</Text>
        </View>
      ) : null,

      experience: data.experience && data.experience.length > 0 ? (
        <View key="experience" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Experience</Text>
          {data.experience.map((exp) => (
            <View key={exp.id} style={styles.rhyhornExperienceItem}>
              <View style={styles.rhyhornExpHeader}>
                <Text style={[styles.rhyhornExpCompany, {color: template.textColor, fontFamily}]}>{exp.company}</Text>
                <Text style={[styles.rhyhornExpDate, {color: template.textColor, fontFamily}]}>{exp.startDate} to {exp.current ? 'Present' : exp.endDate}</Text>
              </View>
              <Text style={[styles.rhyhornExpPosition, {color: template.textColor, fontFamily}]}>{exp.position}</Text>
              <Text style={[styles.rhyhornExpLocation, {color: template.textColor, fontFamily}]}>{exp.location}</Text>
              {exp.website && (
                <Text style={[styles.rhyhornExpWebsite, {color: primaryColor, fontFamily}]}>🔗 {exp.website}</Text>
              )}
              <View style={styles.rhyhornExpDescription}>
                {formatRhyhornDescription(exp.description)}
              </View>
            </View>
          ))}
        </View>
      ) : null,

      education: data.education && data.education.length > 0 ? (
        <View key="education" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Education</Text>
          {data.education.map((edu) => (
            <View key={edu.id} style={styles.rhyhornEduItem}>
              <View style={styles.rhyhornEduHeader}>
                <Text style={[styles.rhyhornEduSchool, {color: template.textColor, fontFamily}]}>{edu.institution}</Text>
                <Text style={[styles.rhyhornEduDate, {color: template.textColor, fontFamily}]}>{edu.startDate} to {edu.current ? 'Present' : edu.endDate}</Text>
              </View>
              <Text style={[styles.rhyhornEduLocation, {color: template.textColor, fontFamily}]}>{edu.location}</Text>
              <Text style={[styles.rhyhornEduDegree, {color: template.textColor, fontFamily}]}>{edu.degree}{edu.field ? ` in ${edu.field}` : ''}</Text>
            </View>
          ))}
        </View>
      ) : null,

      projects: data.projects && data.projects.length > 0 ? (
        <View key="projects" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Projects</Text>
          <View style={styles.rhyhornProjectsGrid}>
            {data.projects.map((project) => (
              <View key={project.id} style={styles.rhyhornProjectItem}>
                <View style={styles.rhyhornProjectHeader}>
                  <Text style={[styles.rhyhornProjectName, {color: template.textColor, fontFamily}]}>{project.name}</Text>
                  <Text style={[styles.rhyhornProjectType, {color: template.textColor, fontFamily}]}>{project.role}</Text>
                </View>
                <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{stripHtml(project.description)}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null,

      certifications: data.certifications && data.certifications.length > 0 ? (
        <View key="certifications" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Certifications</Text>
          <View style={styles.rhyhornCertificationsGrid}>
            {data.certifications.map((cert, idx) => (
              <View key={cert.id || idx} style={styles.rhyhornCertItem}>
                <View style={styles.rhyhornCertHeader}>
                  <Text style={[styles.rhyhornCertName, {color: template.textColor, fontFamily}]}>{cert.name}</Text>
                  <Text style={[styles.rhyhornCertYear, {color: template.textColor, fontFamily}]}>{cert.year || cert.date}</Text>
                </View>
                <Text style={[styles.rhyhornCertIssuer, {color: template.textColor, fontFamily}]}>{cert.issuer}</Text>
              </View>
            ))}
          </View>
        </View>
      ) : null,

      skills: data.skills && data.skills.length > 0 ? (
        <View key="skills" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Skills</Text>
          <View style={styles.rhyhornSkillsGrid}>
            {data.skills.map((skill) => (
              <View key={skill.id} style={styles.rhyhornSkillGroup}>
                <Text style={[styles.rhyhornSkillCategory, {color: template.textColor, fontFamily}]}>{skill.name}</Text>
                <Text style={[styles.rhyhornSkillLevel, {color: template.textColor, fontFamily}]}>{skill.level}</Text>
                <Text style={[styles.rhyhornSkillList, {color: template.textColor, fontFamily}]}>
                  {skill.keywords?.join(', ')}
                </Text>
              </View>
            ))}
          </View>
        </View>
      ) : null,

      references: data.references && data.references.length > 0 && data.references.some(r => r.name && r.name !== 'Available upon request') ? (
        <View key="references" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>References</Text>
          {data.references.map((ref) => (
            <View key={ref.id} style={styles.rhyhornReferenceItem}>
              <Text style={[styles.rhyhornReferenceName, {color: template.textColor, fontFamily}]}>{ref.name}</Text>
              {ref.relationship && <Text style={[styles.rhyhornReferenceRole, {color: template.textColor, fontFamily}]}>{ref.relationship}</Text>}
              {ref.summary && <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{ref.summary}</Text>}
            </View>
          ))}
        </View>
      ) : null,

      languages: data.languages && data.languages.length > 0 ? (
        <View key="languages" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Languages</Text>
          <View style={styles.rhyhornLanguagesRow}>
            {data.languages.map((lang, idx) => (
              <Text key={idx} style={[styles.rhyhornLanguageItem, {color: template.textColor, fontFamily}]}>
                {typeof lang === 'string' ? lang : lang.name}
                {idx < data.languages.length - 1 ? ' • ' : ''}
              </Text>
            ))}
          </View>
        </View>
      ) : null,

      volunteer: data.volunteer && data.volunteer.length > 0 ? (
        <View key="volunteer" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Volunteering</Text>
          {data.volunteer.map((vol, idx) => (
            <View key={vol.id || idx} style={styles.rhyhornEduItem}>
              <View style={styles.rhyhornEduHeader}>
                <Text style={[styles.rhyhornEduSchool, {color: template.textColor, fontFamily}]}>{vol.organization}</Text>
                <Text style={[styles.rhyhornEduDate, {color: template.textColor, fontFamily}]}>{vol.date}</Text>
              </View>
              <Text style={[styles.rhyhornEduDegree, {color: primaryColor, fontFamily}]}>{vol.position} • {vol.location}</Text>
              {vol.summary && <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{vol.summary}</Text>}
            </View>
          ))}
        </View>
      ) : null,

      awards: data.awards && data.awards.length > 0 ? (
        <View key="awards" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Awards</Text>
          {data.awards.map((award, idx) => (
            <View key={award.id || idx} style={styles.rhyhornEduItem}>
              <View style={styles.rhyhornEduHeader}>
                <Text style={[styles.rhyhornEduSchool, {color: template.textColor, fontFamily}]}>{award.title}</Text>
                <Text style={[styles.rhyhornEduDate, {color: template.textColor, fontFamily}]}>{award.date}</Text>
              </View>
              {award.awarder && <Text style={[styles.rhyhornEduDegree, {color: template.textColor, fontFamily}]}>{award.awarder}</Text>}
              {award.summary && <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{award.summary}</Text>}
            </View>
          ))}
        </View>
      ) : null,

      publications: data.publications && data.publications.length > 0 ? (
        <View key="publications" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Publications</Text>
          {data.publications.map((pub, idx) => (
            <View key={pub.id || idx} style={styles.rhyhornEduItem}>
              <View style={styles.rhyhornEduHeader}>
                <Text style={[styles.rhyhornEduSchool, {color: template.textColor, fontFamily}]}>{pub.name}</Text>
                <Text style={[styles.rhyhornEduDate, {color: template.textColor, fontFamily}]}>{pub.date}</Text>
              </View>
              {pub.publisher && <Text style={[styles.rhyhornEduDegree, {color: template.textColor, fontFamily}]}>{pub.publisher}</Text>}
              {pub.summary && <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{pub.summary}</Text>}
            </View>
          ))}
        </View>
      ) : null,

      interests: data.interests && data.interests.length > 0 ? (
        <View key="interests" style={styles.rhyhornSection}>
          <Text style={[styles.rhyhornSectionTitle, {color: template.textColor, borderBottomColor: primaryColor, fontFamily}]}>Interests</Text>
          <View style={styles.rhyhornInterestsRow}>
            {data.interests.map((interest, idx) => (
              <View key={idx} style={styles.rhyhornInterestItem}>
                <Text style={[styles.rhyhornInterestName, {color: template.textColor, fontFamily}]}>{interest.name}</Text>
                {interest.keywords && interest.keywords.length > 0 && (
                  <Text style={[styles.rhyhornInterestKeywords, {color: template.textColor, fontFamily}]}>
                    {interest.keywords.join(', ')}
                  </Text>
                )}
              </View>
            ))}
          </View>
        </View>
      ) : null,
    };

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.rhyhornResume, {transform: [{scale}], backgroundColor: template.backgroundColor}]}>
            {/* Header with Photo */}
            <View style={styles.rhyhornHeader}>
              <Image 
                source={getPictureUri(data.basics.picture) ? {uri: getPictureUri(data.basics.picture)} : profileImage} 
                style={[styles.rhyhornProfilePhoto, {borderColor: primaryColor}]} 
              />
              <View style={styles.rhyhornHeaderRight}>
                <Text style={[styles.rhyhornName, {color: template.textColor, fontFamily}]}>{data.basics.fullName}</Text>
                <Text style={[styles.rhyhornHeadline, {color: template.textColor, fontFamily}]}>{data.basics.headline}</Text>
                
                {/* Contact Row */}
                <View style={styles.rhyhornContactRow}>
                  {data.basics.location && (
                    <View style={styles.rhyhornContactItem}>
                      <Text style={[styles.rhyhornContactIcon, {color: primaryColor}]}>📍</Text>
                      <Text style={[styles.rhyhornContactText, {color: template.textColor, fontFamily}]}>{data.basics.location}</Text>
                    </View>
                  )}
                  {data.basics.phone && (
                    <View style={styles.rhyhornContactItem}>
                      <Text style={[styles.rhyhornContactIcon, {color: primaryColor}]}>📞</Text>
                      <Text style={[styles.rhyhornContactText, {color: template.textColor, fontFamily}]}>{data.basics.phone}</Text>
                    </View>
                  )}
                  {data.basics.email && (
                    <View style={styles.rhyhornContactItem}>
                      <Text style={[styles.rhyhornContactIcon, {color: primaryColor}]}>📧</Text>
                      <Text style={[styles.rhyhornContactText, {color: template.textColor, fontFamily}]}>{data.basics.email}</Text>
                    </View>
                  )}
                  {data.basics.website && (
                    <View style={styles.rhyhornContactItem}>
                      <Text style={[styles.rhyhornContactIcon, {color: primaryColor}]}>🔗</Text>
                      <Text style={[styles.rhyhornContactText, {color: primaryColor, fontFamily, textDecorationLine: 'underline'}]}>{data.basics.website}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>

            {/* Profiles Section */}
            {data.basics.profiles && data.basics.profiles.length > 0 && (
              <View style={styles.rhyhornProfilesSection}>
                <Text style={[styles.rhyhornSectionLabel, {color: template.textColor, fontFamily}]}>Profiles</Text>
                <View style={styles.rhyhornProfilesRow}>
                  {data.basics.profiles.map((profile, idx) => (
                    <View key={idx} style={styles.rhyhornProfileItem}>
                      <Text style={[styles.rhyhornProfileIcon, {color: primaryColor}]}>
                        {profile.network === 'LinkedIn' ? '🔗' : profile.network === 'GitHub' ? '💻' : '🌐'}
                      </Text>
                      <View>
                        <Text style={[styles.rhyhornProfileName, {color: template.textColor, fontFamily}]}>{profile.username}</Text>
                        <Text style={[styles.rhyhornProfileUrl, {color: template.textColor, fontFamily}]}>{profile.network}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Divider */}
            <View style={[styles.rhyhornDivider, {backgroundColor: primaryColor}]} />

            {/* Sections rendered in layout order */}
            {rhyhornSectionOrder.map(key => rhyhornSectionMap[key] ?? null)}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // AZURILL TEMPLATE - Matches reference design with LEFT SIDEBAR and TIMELINE
  if (template.id === 'azurill') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.azurillResume, {transform: [{scale}]}]}>
            {/* HEADER - FULL WIDTH CENTERED */}
            <View style={styles.azurillHeaderSection}>
              <Image source={data.basics.picture ? {uri: String(data.basics.picture)} : profileImage} style={[styles.azurillHeaderPhoto, {borderColor: primaryColor}]} />
              <Text style={[styles.azurillHeaderName, {color: template.textColor, fontFamily}]}>
                {data.basics.fullName}
              </Text>
              <Text style={[styles.azurillHeaderHeadline, {color: template.textColor, fontFamily}]}>
                {data.basics.headline}
              </Text>
              
              {/* Contact Info - Centered with icons */}
              <View style={styles.azurillContactRow}>
                <Text style={[styles.azurillContactItem, {color: primaryColor, fontFamily}]}>
                  📍 {data.basics.location}
                </Text>
                <Text style={[styles.azurillContactItem, {color: primaryColor, fontFamily}]}>
                  � {data.basics.phone}
                </Text>
              </View>
              <View style={styles.azurillContactRow}>
                <Text style={[styles.azurillContactItem, {color: primaryColor, fontFamily}]}>
                  � {data.basics.email}
                </Text>
                {data.basics.website && (
                  <Text style={[styles.azurillContactItem, {color: primaryColor, fontFamily}]}>
                    🌐 {data.basics.website}
                  </Text>
                )}
              </View>
            </View>

            {/* Two Column Layout */}
            <View style={styles.azurillColumns}>
              {/* LEFT MAIN CONTENT */}
              <View style={styles.azurillMainContent}>
                {/* SUMMARY */}
                {data.basics.summary && (
                  <View style={styles.azurillMainSection}>
                    <Text style={[styles.azurillMainSectionTitle, {color: primaryColor, fontFamily}]}>
                      PROFESSIONAL SUMMARY
                    </Text>
                    <View style={[styles.azurillSectionDivider, {backgroundColor: primaryColor}]} />
                    <Text style={[styles.azurillBodyText, {color: template.textColor, fontFamily}]}>
                      {data.basics.summary}
                    </Text>
                  </View>
                )}

                {/* EXPERIENCE */}
                {data.experience.length > 0 && (
                  <View style={styles.azurillMainSection}>
                    <Text style={[styles.azurillMainSectionTitle, {color: primaryColor, fontFamily}]}>
                      WORK EXPERIENCE
                    </Text>
                    <View style={[styles.azurillSectionDivider, {backgroundColor: primaryColor}]} />
                    {data.experience.map((exp) => (
                      <View key={exp.id} style={styles.azurillExpItem}>
                        <View style={styles.azurillExpHeader}>
                          <Text style={[styles.azurillExpCompany, {color: template.textColor, fontFamily}]}>
                            {exp.company}
                          </Text>
                          <Text style={[styles.azurillExpDate, {color: template.textColor, fontFamily}]}>
                            {exp.startDate} to {exp.current ? 'Present' : exp.endDate}
                          </Text>
                        </View>
                        <Text style={[styles.azurillExpPosition, {color: template.textColor, fontFamily}]}>
                          {exp.position}
                        </Text>
                        <Text style={[styles.azurillExpLocation, {color: template.textColor, fontFamily}]}>
                          {exp.location}
                        </Text>
                        <View style={styles.azurillExpDescription}>
                          {formatDescription(exp.description)}
                        </View>
                      </View>
                    ))}
                  </View>
                )}

                {/* EDUCATION */}
                {data.education.length > 0 && (
                  <View style={styles.azurillMainSection}>
                    <Text style={[styles.azurillMainSectionTitle, {color: primaryColor, fontFamily}]}>
                      EDUCATION
                    </Text>
                    <View style={[styles.azurillSectionDivider, {backgroundColor: primaryColor}]} />
                    {data.education.map((edu) => (
                      <View key={edu.id} style={styles.azurillEduItem}>
                        <Text style={[styles.azurillEduSchool, {color: template.textColor, fontFamily}]}>
                          {edu.institution}
                        </Text>
                        <Text style={[styles.azurillEduDegree, {color: template.textColor, fontFamily}]}>
                          {edu.degree}
                        </Text>
                        <Text style={[styles.azurillEduLocation, {color: template.textColor, fontFamily}]}>
                          {edu.field}
                        </Text>
                        <Text style={[styles.azurillEduDate, {color: template.textColor, fontFamily}]}>
                          {edu.startDate} to {edu.current ? 'Present' : edu.endDate}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>

              {/* RIGHT SIDEBAR */}
              <View style={[styles.azurillSidebar, {backgroundColor: accentColor}]}>
                {/* PROFILES */}
                {data.basics.profiles && data.basics.profiles.length > 0 && (
                  <View style={styles.azurillSection}>
                    <Text style={[styles.azurillSectionTitle, {color: primaryColor, fontFamily}]}>
                      Profiles
                    </Text>
                    {data.basics.profiles.map((profile, idx) => (
                      <View key={idx} style={styles.azurillProfileItem}>
                        <Text style={[styles.azurillProfileIcon, {color: primaryColor}]}>
                          {profile.network === 'LinkedIn' ? '🔗' : '💻'}
                        </Text>
                        <View>
                          <Text style={[styles.azurillProfileNetwork, {color: template.textColor, fontFamily}]}>
                            {profile.username}
                          </Text>
                          <Text style={[styles.azurillProfileLabel, {color: template.textColor, fontFamily}]}>
                            {profile.network}
                          </Text>
                        </View>
                      </View>
                    ))}
                  </View>
                )}

              {/* VOLUNTEER */}
              {data.volunteer && data.volunteer.length > 0 && (
                <View style={styles.rhyhornSection}>
                  <Text style={[styles.rhyhornSectionTitle, {color: primaryColor, fontFamily}]}>VOLUNTEERING</Text>
                  {data.volunteer.map((vol: any, idx: number) => (
                    <View key={idx} style={styles.rhyhornEduItem}>
                      <View style={styles.rhyhornEduHeader}>
                        <Text style={[styles.rhyhornEduSchool, {color: template.textColor, fontFamily}]}>{vol.organization}</Text>
                        <Text style={[styles.rhyhornEduDate, {color: template.textColor, fontFamily}]}>{vol.date}</Text>
                      </View>
                      <Text style={[styles.rhyhornEduDegree, {color: primaryColor, fontFamily}]}>{vol.position} • {vol.location}</Text>
                      {vol.summary && <Text style={[styles.rhyhornBodyText, {color: template.textColor, fontFamily}]}>{vol.summary}</Text>}
                    </View>
                  ))}
                </View>
              )}

                {/* SKILLS - Grouped by category */}
                {data.skills.length > 0 && (
                  <View style={styles.azurillSection}>
                    <Text style={[styles.azurillSectionTitle, {color: primaryColor, fontFamily}]}>
                      Skills
                    </Text>
                    {/* Hardcoded skill groups for demonstration */}
                    <View style={styles.azurillSkillGroup}>
                      <Text style={[styles.azurillSkillCategory, {fontFamily}]}>Web Technologies</Text>
                      <Text style={[styles.azurillSkillLevel, {fontFamily}]}>Advanced</Text>
                      <View style={styles.azurillKeywords}>
                        {['HTML5', 'JavaScript', 'PHP', 'Python'].map((skill, idx) => (
                          <View key={idx} style={[styles.azurillKeywordBadge, {backgroundColor: primaryColor}]}>
                            <Text style={[styles.azurillKeywordText, {color: '#FFF'}]}>{skill}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                    <View style={styles.azurillSkillGroup}>
                      <Text style={[styles.azurillSkillCategory, {fontFamily}]}>Web Frameworks</Text>
                      <Text style={[styles.azurillSkillLevel, {fontFamily}]}>Intermediate</Text>
                      <View style={styles.azurillKeywords}>
                        {['React.js', 'Angular', 'Vue.js', 'Laravel', 'Django'].map((skill, idx) => (
                          <View key={idx} style={[styles.azurillKeywordBadge, {backgroundColor: primaryColor}]}>
                            <Text style={[styles.azurillKeywordText, {color: '#FFF'}]}>{skill}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                    <View style={styles.azurillSkillGroup}>
                      <Text style={[styles.azurillSkillCategory, {fontFamily}]}>Tools</Text>
                      <Text style={[styles.azurillSkillLevel, {fontFamily}]}>Intermediate</Text>
                      <View style={styles.azurillKeywords}>
                        {['Webpack', 'Git', 'Jenkins', 'Docker', 'JIRA'].map((skill, idx) => (
                          <View key={idx} style={[styles.azurillKeywordBadge, {backgroundColor: primaryColor}]}>
                            <Text style={[styles.azurillKeywordText, {color: '#FFF'}]}>{skill}</Text>
                          </View>
                        ))}
                      </View>
                    </View>
                  </View>
                )}

                {/* CERTIFICATIONS */}
                {data.certifications && data.certifications.length > 0 && (
                  <View style={styles.azurillSection}>
                    <Text style={[styles.azurillSectionTitle, {color: primaryColor, fontFamily}]}>
                      Certifications
                    </Text>
                    {data.certifications.map((cert, idx) => (
                      <View key={idx} style={styles.azurillCertItem}>
                        <Text style={[styles.azurillCertName, {color: template.textColor, fontFamily}]}>
                          {cert.name}
                        </Text>
                        <Text style={[styles.azurillCertIssuer, {color: template.textColor, fontFamily}]}>
                          {cert.issuer}
                        </Text>
                        <Text style={[styles.azurillCertDate, {color: template.textColor, fontFamily}]}>
                          {cert.year}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* AWARDS */}
                {data.awards && data.awards.length > 0 && (
                  <View style={styles.azurillSection}>
                    <Text style={[styles.azurillSectionTitle, {color: primaryColor, fontFamily}]}>Awards</Text>
                    {data.awards.map((award: any, idx: number) => (
                      <View key={idx} style={styles.azurillProfileItem}>
                        <Text style={[styles.azurillProfileNetwork, {color: template.textColor, fontFamily}]}>{award.title}</Text>
                        <Text style={[styles.azurillProfileLabel, {color: template.textColor, fontFamily}]}>{award.awarder} • {award.date}</Text>
                      </View>
                    ))}
                  </View>
                )}

                {/* PROJECTS */}
                {data.projects && data.projects.length > 0 && (
                  <View style={styles.azurillSection}>
                    <Text style={[styles.azurillSectionTitle, {color: primaryColor, fontFamily}]}>
                      Projects
                    </Text>
                    {data.projects.map((project) => (
                      <View key={project.id} style={styles.azurillProjectItem}>
                        <Text style={[styles.azurillProjectName, {color: template.textColor, fontFamily}]}>{project.name}</Text>
                        <Text style={[styles.azurillProjectRole, {color: template.textColor, fontFamily}]}>{project.role || 'Project Lead'}</Text>
                        <Text style={[styles.azurillBodyText, {color: template.textColor, fontFamily}]}>{stripHtml(project.description)}</Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // NOSEPASS TEMPLATE - Matches reference design with left-aligned headers
  if (template.id === 'nosepass') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={styles.nosepassPage}>
            {/* HEADER ROW - Name, Headline, Contact */}
            <View style={styles.nosepassHeaderRow}>
              {/* Left column - Name, Headline, Contact */}
              <View style={styles.nosepassColLeft}>
                {/* Empty left column in header? Or maybe name aligns with section headers? 
                   In references, the Name is big and usually spans or is on the right. 
                   But let's follow the PDF logic: Header Left = Name, Header Right = Photo?
                   Actually the styles `nosepassColLeft` has specific width 100 which is for SECTION HEADERS.
                   For the MAIN HEADER, we might need a different structure if the name is wider than 100px.
                   Let's use a flexible header row.
                */}
              </View>

              {/* Right column - Main Content of Header */}
              <View style={styles.nosepassColRight}>
                <View style={{flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12}}>
                   <View style={{flex: 1}}>
                      <Text style={[styles.nosepassName, {color: '#000', fontFamily}]}>
                        {data.basics.fullName}
                      </Text>
                      <Text style={[styles.nosepassHeadline, {color: '#333', fontFamily}]}>
                        {data.basics.headline}
                      </Text>
                   </View>
                   <Image source={profileImage} style={styles.nosepassPhoto} />
                </View>

                {/* Contact Info */}
                <View style={styles.nosepassContactInfo}>
                   <Text style={[styles.nosepassContactText, {color: '#444', fontFamily}]}>📍 {data.basics.location}</Text>
                   <Text style={[styles.nosepassContactText, {color: '#444', fontFamily}]}>📞 {data.basics.phone}</Text>
                   <Text style={[styles.nosepassContactText, {color: '#444', fontFamily}]}>📧 {data.basics.email}</Text>
                   {data.basics.website && (
                      <Text style={[styles.nosepassContactText, {color: '#444', fontFamily}]}>🌐 {data.basics.website}</Text>
                   )}
                </View>
                
                {/* Summary (if part of header block visual) */}
                {data.basics.summary && (
                  <View style={{marginTop: 12}}>
                    <Text style={[styles.bodyText, {color: '#333', fontFamily}]}>{data.basics.summary}</Text>
                  </View>
                )}
              </View>
            </View>

            {/* SECTIONS */}
            
            {/* Experience Section */}
            {data.experience.length > 0 && (
              <View style={styles.nosepassSection}>
                {/* Left Column: Title + Marker */}
                <View style={styles.nosepassColLeft}>
                   <Text style={[styles.nosepassColLeftText, {color: primaryColor, fontFamily}]}>EXPERIENCE</Text>
                   <View style={[styles.nosepassMarkerBox, {backgroundColor: primaryColor}]} />
                </View>
                
                {/* Right Column: Content */}
                <View style={styles.nosepassColRight}>
                  {data.experience.map((exp) => (
                    <View key={exp.id} style={styles.nosepassEntryRow}>
                      <Text style={[styles.nosepassEntryDate, {color: '#666', fontFamily}]}>
                        {exp.startDate} – {exp.current ? 'Present' : exp.endDate}
                      </Text>
                      <View style={styles.nosepassEntryContent}>
                        <Text style={[styles.nosepassEntryTitle, {color: '#000', fontFamily}]}>{exp.position}</Text>
                        <Text style={[styles.nosepassEntrySubtitle, {color: '#444', fontFamily}]}>{exp.company} - {exp.location}</Text>
                        <View style={styles.nosepassEntryDesc}>
                          {formatDescription(exp.description)}
                        </View>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Education Section */}
            {data.education.length > 0 && (
              <View style={styles.nosepassSection}>
                <View style={styles.nosepassColLeft}>
                   <Text style={[styles.nosepassColLeftText, {color: primaryColor, fontFamily}]}>EDUCATION</Text>
                   <View style={[styles.nosepassMarkerBox, {backgroundColor: primaryColor}]} />
                </View>
                <View style={styles.nosepassColRight}>
                  {data.education.map((edu) => (
                    <View key={edu.id} style={styles.nosepassEntryRow}>
                      <Text style={[styles.nosepassEntryDate, {color: '#666', fontFamily}]}>
                        {edu.startDate} – {edu.current ? 'Present' : edu.endDate}
                      </Text>
                      <View style={styles.nosepassEntryContent}>
                        <Text style={[styles.nosepassEntryTitle, {color: '#000', fontFamily}]}>{edu.degree}</Text>
                        <Text style={[styles.nosepassEntrySubtitle, {color: '#444', fontFamily}]}>{edu.institution}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Projects Section */}
            {data.projects && data.projects.length > 0 && (
              <View style={styles.nosepassSection}>
                <View style={styles.nosepassColLeft}>
                   <Text style={[styles.nosepassColLeftText, {color: primaryColor, fontFamily}]}>PROJECTS</Text>
                   <View style={[styles.nosepassMarkerBox, {backgroundColor: primaryColor}]} />
                </View>
                <View style={styles.nosepassColRight}>
                  {data.projects.map((project) => (
                    <View key={project.id} style={styles.nosepassEntryRow}>
                      <View style={styles.nosepassEntryContent}>
                        <Text style={[styles.nosepassEntryTitle, {color: '#000', fontFamily}]}>{project.name}</Text>
                        <Text style={[styles.nosepassEntryDesc, {color: '#333', fontFamily}]}>{stripHtml(project.description)}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}

             {/* Skills Section */}
             {data.skills.length > 0 && (
              <View style={styles.nosepassSection}>
                <View style={styles.nosepassColLeft}>
                   <Text style={[styles.nosepassColLeftText, {color: primaryColor, fontFamily}]}>SKILLS</Text>
                   <View style={[styles.nosepassMarkerBox, {backgroundColor: primaryColor}]} />
                </View>
                <View style={styles.nosepassColRight}>
                  <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
                  {data.skills.map((skill) => (
                     <View key={skill.id} style={{marginRight: 16, marginBottom: 8}}>
                        <Text style={[styles.nosepassEntryTitle, {fontSize: 11, marginBottom: 2}]}>{skill.name}</Text>
                        <Text style={{fontSize: 10, color: '#555'}}>{skill.level}</Text>
                     </View>
                  ))}
                  </View>
                </View>
              </View>
            )}

            {/* Certifications Section */}
            {data.certifications && data.certifications.length > 0 && (
              <View style={styles.nosepassSection}>
                <View style={styles.nosepassColLeft}>
                   <Text style={[styles.nosepassColLeftText, {color: primaryColor, fontFamily}]}>CERTIFICATIONS</Text>
                   <View style={[styles.nosepassMarkerBox, {backgroundColor: primaryColor}]} />
                </View>
                <View style={styles.nosepassColRight}>
                  {data.certifications.map((cert) => (
                    <View key={cert.id} style={styles.nosepassEntryRow}>
                      <View style={styles.nosepassEntryContent}>
                        <Text style={[styles.nosepassEntryTitle, {color: '#000', fontFamily}]}>{cert.name}</Text>
                        <Text style={[styles.nosepassEntrySubtitle, {color: '#444', fontFamily}]}>{cert.issuer} - {cert.year}</Text>
                      </View>
                    </View>
                  ))}
                </View>
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // DITTO TEMPLATE - Matches reference design exactly
  if (template.id === 'ditto') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.dittoResume, {transform: [{scale}]}]}>
            {/* HEADER */}
            <View style={styles.dittoHeader}>
              {/* Profile Photo - LEFT SIDE */}
              <View style={styles.onyxPhotoContainer}>
                <Image source={profileImage} style={styles.onyxPhoto} />
              </View>
              
              {/* Name and Contact Info - RIGHT SIDE */}
              <View style={styles.onyxHeaderRight}>
                <Text style={[styles.onyxName, {color: template.textColor, fontFamily}]}>
                  {data.basics.fullName}
                </Text>
                <Text style={[styles.onyxHeadline, {color: template.textColor, fontFamily}]}>
                  {data.basics.headline}
                </Text>
                
                {/* Contact Info */}
                <View style={styles.onyxContactRow}>
                  <Text style={[styles.onyxContactText, {color: primaryColor, fontFamily}]}>
                    📍 {data.basics.location}
                  </Text>
                  <Text style={[styles.onyxContactText, {color: primaryColor, fontFamily}]}>
                    📞 {data.basics.phone}
                  </Text>
                </View>
                <View style={styles.onyxContactRow}>
                  <Text style={[styles.onyxContactText, {color: primaryColor, fontFamily}]}>
                    📧 {data.basics.email}
                  </Text>
                  {data.basics.website && (
                    <Text style={[styles.onyxContactText, {color: primaryColor, fontFamily}]}>
                      🌐 {data.basics.website}
                    </Text>
                  )}
                </View>

                {/* Profiles */}
                {data.basics.profiles && data.basics.profiles.length > 0 && (
                  <View style={styles.onyxProfilesRow}>
                    {data.basics.profiles.map((profile, idx) => (
                      <View key={idx} style={styles.onyxProfileBadge}>
                        <Text style={[styles.onyxProfileIcon, {color: primaryColor}]}>
                          {profile.network === 'LinkedIn' ? '🔗' : '💻'}
                        </Text>
                        <Text style={[styles.onyxProfileText, {color: primaryColor, fontFamily}]}>
                          {profile.username}
                        </Text>
                      </View>
                    ))}
                  </View>
                )}
              </View>
            </View>

            {/* Border under header */}
            <View style={[styles.onyxDivider, {backgroundColor: primaryColor}]} />

            {/* Summary */}
            {data.basics.summary && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  Summary
                </Text>
                <Text style={[styles.onyxBodyText, {color: template.textColor, fontFamily}]}>
                  {data.basics.summary}
                </Text>
              </View>
            )}

            {/* Experience */}
            {data.experience.length > 0 && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  Experience
                </Text>
                {data.experience.map((exp) => (
                  <View key={exp.id} style={styles.onyxExperienceItem}>
                    <View style={styles.onyxExpHeader}>
                      <View style={styles.onyxExpLeft}>
                        <Text style={[styles.onyxExpCompany, {color: template.textColor, fontFamily}]}>
                          {exp.company}
                        </Text>
                        <Text style={[styles.onyxExpPosition, {color: template.textColor, fontFamily}]}>
                          {exp.position}
                        </Text>
                        {exp.location && (
                          <Text style={[styles.onyxExpLocation, {color: template.textColor, fontFamily}]}>
                            {exp.location}
                          </Text>
                        )}
                      </View>
                      <Text style={[styles.onyxExpDate, {color: template.textColor, fontFamily}]}>
                        {exp.startDate} to {exp.current ? 'Present' : exp.endDate}
                      </Text>
                    </View>
                    <View style={styles.onyxExpDescription}>
                      {formatDescription(exp.description)}
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Education */}
            {data.education.length > 0 && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  Education
                </Text>
                {data.education.map((edu) => (
                  <View key={edu.id} style={styles.onyxEduItem}>
                    <View style={styles.onyxEduHeader}>
                      <View style={styles.onyxEduLeft}>
                        <Text style={[styles.onyxEduSchool, {color: template.textColor, fontFamily}]}>
                          {edu.institution}
                        </Text>
                        <Text style={[styles.onyxEduDegree, {color: template.textColor, fontFamily}]}>
                          {edu.degree}
                        </Text>
                        <Text style={[styles.onyxEduField, {color: template.textColor, fontFamily}]}>
                          {edu.field}
                        </Text>
                      </View>
                      <Text style={[styles.onyxEduDate, {color: template.textColor, fontFamily}]}>
                        {edu.startDate} to {edu.current ? 'Present' : edu.endDate}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            )}

            {/* Projects */}
            {data.projects && data.projects.length > 0 && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  Projects
                </Text>
                {data.projects.map((project) => (
                  <View key={project.id} style={styles.onyxProjectItem}>
                    <Text style={[styles.onyxProjectName, {color: template.textColor, fontFamily}]}>
                      {project.name}
                    </Text>
                    <Text style={[styles.onyxProjectRole, {color: template.textColor, fontFamily}]}>
                      {project.role || 'Project Lead'}
                    </Text>
                    <Text style={[styles.onyxBodyText, {color: template.textColor, fontFamily}]}>
                      {project.description}
                    </Text>
                  </View>
                ))}
              </View>
            )}

            {/* Certifications - 2 columns */}
            {data.certifications && data.certifications.length > 0 && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  Certifications
                </Text>
                <View style={styles.onyxCertGrid}>
                  {data.certifications.map((cert, idx) => (
                    <View key={idx} style={styles.onyxCertItem}>
                      <View style={styles.onyxCertHeader}>
                        <Text style={[styles.onyxCertName, {color: template.textColor, fontFamily}]}>
                          {cert.name}
                        </Text>
                        <Text style={[styles.onyxCertYear, {color: template.textColor, fontFamily}]}>
                          {cert.year}
                        </Text>
                      </View>
                      <Text style={[styles.onyxCertIssuer, {color: template.textColor, fontFamily}]}>
                        {cert.issuer}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Skills - 3 columns */}
            {data.skills.length > 0 && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  Skills
                </Text>
                <View style={styles.onyxSkillsGrid}>
                  {data.skills.map((skill) => (
                    <View key={skill.id} style={styles.onyxSkillGroup}>
                      <Text style={[styles.onyxSkillCategory, {color: template.textColor, fontFamily}]}>
                        {skill.name}
                      </Text>
                      <Text style={[styles.onyxSkillLevel, {color: template.textColor, fontFamily}]}>
                        {skill.level}
                      </Text>
                      {skill.keywords && skill.keywords.length > 0 && (
                        <Text style={[styles.onyxSkillList, {color: template.textColor, fontFamily}]}>
                          {skill.keywords.join(', ')}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* References */}
            {data.references && data.references.length > 0 && (
              <View style={styles.onyxSection}>
                <Text style={[styles.onyxSectionTitle, {color: primaryColor, fontFamily}]}>
                  References
                </Text>
                {data.references.map((ref, idx) => (
                  <Text key={idx} style={[styles.onyxBodyText, {color: template.textColor, fontFamily}]}>
                    {ref.name}
                  </Text>
                ))}
              </View>
            )}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // BRONZOR TEMPLATE - Modern single-column design (matches reference image)
  if (template.id === 'bronzor' || template.layout === 'two-column') {
    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.bronzorResume, {transform: [{scale}]}]}>
            {/* HEADER */}
            <View style={styles.bronzorHeader}>
              <Text style={[styles.bronzorName, {color: primaryColor, fontFamily}]}>
                {data.basics.fullName}
              </Text>
              <Text style={[styles.bronzorHeadline, {color: template.textColor, fontFamily}]}>
                {data.basics.headline}
              </Text>
              <View style={styles.bronzorContactRow}>
                <Text style={[styles.bronzorContactItem, {fontFamily}]}>
                  📍 {data.basics.location}
                </Text>
                <Text style={[styles.bronzorContactItem, {fontFamily}]}>
                  📞 {data.basics.phone}
                </Text>
                <Text style={[styles.bronzorContactItem, {fontFamily}]}>
                  📧 {data.basics.email}
                </Text>
                {data.basics.website && (
                  <Text style={[styles.bronzorContactItem, {fontFamily}]}>
                    🌐 {data.basics.website}
                  </Text>
                )}
              </View>
            </View>

            {/* PROFILES - Moved up */}
            {data.basics.profiles && data.basics.profiles.length > 0 && (
              <View style={styles.bronzorProfilesSection}>
                <Text style={[styles.bronzorSectionTitle, {color: primaryColor, fontFamily, borderBottomColor: primaryColor}]}>
                  Profiles
                </Text>
                <View style={styles.bronzorProfilesRow}>
                  {data.basics.profiles.map((profile, idx) => (
                    <View key={idx} style={styles.bronzorProfileItem}>
                      <Text style={[styles.bronzorProfileNetwork, {color: template.textColor, fontFamily}]}>
                        {profile.network}
                      </Text>
                      <Text style={[styles.bronzorProfileUsername, {color: template.textColor, fontFamily}]}>
                        {profile.username}
                      </Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* All sections in a single column */}
            <View>
              {/* SUMMARY */}
              {data.basics.summary && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    Summary
                  </Text>
                  <Text style={[styles.bodyText, {color: template.textColor, fontFamily}]}>
                    {data.basics.summary}
                  </Text>
                </View>
              )}

              {/* EXPERIENCE */}
              {data.experience.length > 0 && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    Experience
                  </Text>
                  {data.experience.map((exp) => (
                    <View key={exp.id} style={styles.experienceItem}>
                      <View style={styles.expHeader}>
                        <Text style={[styles.expCompany, {color: template.textColor, fontFamily}]}>
                          {exp.company}
                        </Text>
                        <Text style={[styles.expDate, {color: template.textColor}]}>
                          {exp.startDate} to {exp.current ? 'Present' : exp.endDate}
                        </Text>
                      </View>
                      <Text style={[styles.expPosition, {color: primaryColor, fontFamily}]}>
                        {exp.position}
                      </Text>
                      <Text style={[styles.expLocation, {color: template.textColor, fontFamily}]}>
                        {exp.location}
                      </Text>
                      <View style={styles.expBullets}>
                        {formatDescription(exp.description)}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {data.education.length > 0 && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    Education
                  </Text>
                  {data.education.map((edu) => (
                    <View key={edu.id} style={styles.educationItem}>
                      <Text style={[styles.eduSchool, {color: template.textColor, fontFamily}]}>
                        {edu.institution}
                      </Text>
                      <Text style={[styles.eduDegree, {color: primaryColor, fontFamily}]}>
                        {edu.degree}
                      </Text>
                      <Text style={[styles.eduDate, {color: template.textColor}]}>
                        {edu.startDate} to {edu.current ? 'Present' : edu.endDate}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {/* PROJECTS */}
              {data.projects && data.projects.length > 0 && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    Projects
                  </Text>
                  {data.projects.map((project) => (
                    <View key={project.id} style={styles.projectItem}>
                      <Text style={[styles.projectName, {color: template.textColor, fontFamily}]}>
                        {project.name}
                      </Text>
                      <Text style={[styles.projectRole, {color: primaryColor, fontFamily}]}>
                        Project Lead
                      </Text>
                      <Text style={[styles.bodyText, {color: template.textColor, fontFamily}]}>
                        {project.description}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {data.education.length > 0 && template.id === 'gengar' && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    EDUCATION
                  </Text>
                  {data.education.map((edu) => (
                    <View key={edu.id} style={styles.educationItem}>
                      <Text style={[styles.eduSchool, {color: template.textColor, fontFamily}]}>
                        {edu.institution}
                      </Text>
                      <Text style={[styles.eduDegree, {color: primaryColor, fontFamily}]}>
                        {edu.degree}
                      </Text>
                      <Text style={[styles.eduDate, {color: template.textColor}]}>
                        {edu.startDate} to {edu.current ? 'Present' : edu.endDate}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // GENERIC SIDEBAR LAYOUT FOR OTHER SIDEBAR TEMPLATES
  if (template.layout === 'sidebar-left' || template.layout === 'sidebar-right') {
    const sidebarOnLeft = template.layout === 'sidebar-left';

    const sidebarContent = (() => {
      if (template.id === 'chikorita') {
        return (
          <>
            <View style={[styles.sidebarProfile, { borderBottomColor: 'rgba(255,255,255,0.2)'}]}>
              {/* Image removed from here */}
            </View>
            <View style={styles.sidebarSection}>
              <Text style={[styles.sidebarSectionTitle, {color: '#FFFFFF', fontFamily, borderBottomColor: 'rgba(255,255,255,0.2)'}]}>
                CONTACT
              </Text>
              <Text style={[styles.sidebarText, {color: '#FFFFFF'}]}>📧 {data.basics.email}</Text>
              <Text style={[styles.sidebarText, {color: '#FFFFFF'}]}>📱 {data.basics.phone}</Text>
              <Text style={[styles.sidebarText, {color: '#FFFFFF'}]}>📍 {data.basics.location}</Text>
            </View>

            {data.skills.length > 0 && (
              <View style={styles.sidebarSection}>
                <Text style={[styles.sidebarSectionTitle, {color: '#FFFFFF', fontFamily, borderBottomColor: 'rgba(255,255,255,0.2)'}]}>
                  SKILLS
                </Text>
                <View style={styles.skillsList}>
                  {data.skills.slice(0, 5).map((skill) => (
                    <View key={skill.id} style={[styles.skillBadge, {backgroundColor: '#FFFFFF'}]}>
                      <Text style={[styles.skillBadgeText, {color: accentColor, fontFamily}]}>{skill.name}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {data.education.length > 0 && (
              <View style={styles.sidebarSection}>
                <Text style={[styles.sidebarSectionTitle, {color: '#FFFFFF', fontFamily, borderBottomColor: 'rgba(255,255,255,0.2)'}]}>EDUCATION</Text>
                {data.education.map((edu) => (
                  <View key={edu.id}>
                    <Text style={[styles.sidebarEduDegree, {color: '#FFFFFF', fontFamily}]}>{edu.degree}</Text>
                    <Text style={[styles.sidebarEduSchool, {color: '#FFFFFF', fontFamily, opacity: 0.8}]}>{edu.institution}</Text>
                    <Text style={[styles.sidebarEduDate, {color: '#FFFFFF', opacity: 0.7}]}>{edu.startDate} - {edu.current ? 'Present' : edu.endDate}</Text>
                  </View>
                ))}
              </View>
            )}
          </>
        );
      }

      if (template.id === 'gengar') {
        return (
          <>
            <View style={[styles.sidebarTopBand, {backgroundColor: accentColor}]}> 
              <View style={styles.sidebarProfile}>
                <Image source={profileImage} style={styles.gengarProfilePhoto} />
                <Text style={[styles.sidebarName, {color: '#FFFFFF', fontFamily, textAlign: 'center'}]}>{data.basics.fullName}</Text>
                <Text style={[styles.sidebarTitle, {color: '#FFFFFF', fontFamily, textAlign: 'center'}]}>{data.basics.headline}</Text>
              </View>
            </View>

            <View style={[styles.sidebarLowerBand, {backgroundColor: lighterAccent}]}> 
              <View style={styles.sidebarSection}>
                <Text style={[styles.sidebarText, {color: template.textColor}]}>📧 {data.basics.email}</Text>
                <Text style={[styles.sidebarText, {color: template.textColor}]}>📱 {data.basics.phone}</Text>
                <Text style={[styles.sidebarText, {color: template.textColor}]}>📍 {data.basics.location}</Text>
                {data.basics.website && <Text style={[styles.sidebarText, {color: template.textColor}]}>🌐 {data.basics.website}</Text>}
              </View>

              {data.basics.profiles && data.basics.profiles.length > 0 && (
                <View style={styles.sidebarSection}>
                  <Text style={[styles.sidebarSectionTitle, {color: template.textColor, fontFamily, borderBottomColor: 'rgba(0,0,0,0.08)'}]}>Profiles</Text>
                  {data.basics.profiles.map((profile, idx) => (
                    <View key={idx} style={{marginBottom: 4}}>
                      <Text style={[styles.sidebarText, {color: template.textColor, fontWeight: 'bold'}]}>{profile.network}</Text>
                      <Text style={[styles.sidebarText, {color: template.textColor}]}>{profile.username}</Text>
                    </View>
                  ))}
                </View>
              )}

              {data.skills.length > 0 && (
                <View style={styles.sidebarSection}>
                  <Text style={[styles.sidebarSectionTitle, {color: template.textColor, fontFamily, borderBottomColor: 'rgba(0,0,0,0.08)'}]}>Skills</Text>
                  {data.skills.map(skill => (
                    <View key={skill.id} style={{marginBottom: 4}}>
                      <Text style={[styles.sidebarText, {color: template.textColor, fontWeight: 'bold'}]}>{skill.name}</Text>
                      <Text style={[styles.sidebarText, {color: template.textColor}]}>{skill.level}</Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </>
        );
      }

      // Generic sidebar
      return (
        <>
          <View style={styles.sidebarProfile}>
            <Text style={[styles.sidebarName, {color: primaryColor, fontFamily}]}>{data.basics.fullName}</Text>
            <Text style={[styles.sidebarTitle, {color: template.textColor, fontFamily}]}>{data.basics.headline}</Text>
          </View>

          <View style={styles.sidebarSection}>
            <Text style={[styles.sidebarSectionTitle, {color: primaryColor, fontFamily}]}>CONTACT</Text>
            <Text style={[styles.sidebarText, {color: template.textColor}]}>📧 {data.basics.email}</Text>
            <Text style={[styles.sidebarText, {color: template.textColor}]}>📱 {data.basics.phone}</Text>
            <Text style={[styles.sidebarText, {color: template.textColor}]}>📍 {data.basics.location}</Text>
          </View>

          {data.skills.length > 0 && (
            <View style={styles.sidebarSection}>
              <Text style={[styles.sidebarSectionTitle, {color: primaryColor, fontFamily}]}>SKILLS</Text>
              <View style={styles.skillsList}>
                {data.skills.slice(0, 5).map((skill) => (
                  <View key={skill.id} style={[styles.skillBadge, {backgroundColor: primaryColor}]}>
                    <Text style={[styles.skillBadgeText, {color: '#FFF', fontFamily}]}>{skill.name}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {data.education.length > 0 && (
            <View style={styles.sidebarSection}>
              <Text style={[styles.sidebarSectionTitle, {color: primaryColor, fontFamily}]}>EDUCATION</Text>
              {data.education.map((edu) => (
                <View key={edu.id}>
                  <Text style={[styles.sidebarEduDegree, {color: template.textColor, fontFamily}]}>{edu.degree}</Text>
                  <Text style={[styles.sidebarEduSchool, {color: primaryColor, fontFamily}]}>{edu.institution}</Text>
                  <Text style={[styles.sidebarEduDate, {color: '#999'}]}>{edu.startDate} - {edu.current ? 'Present' : edu.endDate}</Text>
                </View>
              ))}
            </View>
          )}
        </>
      );
    })();

    return (
      <SafeAreaView style={styles.safeArea}>
        <ScrollView style={styles.container} contentContainerStyle={styles.previewContent}>
          <View style={[styles.twoColumnResume, {transform: [{scale}], flexDirection: sidebarOnLeft ? 'row' : 'row-reverse'}]}>
            {/* SIDEBAR */}
            <View style={[styles.sidebar, {backgroundColor: accentColor}]}>{sidebarContent}</View>

            {/* MAIN CONTENT */}
            <View style={styles.mainContent}>
             {template.id === 'chikorita' ? (
                <View style={{flexDirection: 'row', alignItems: 'center', marginBottom: 20}}>
                  <Image source={profileImage} style={styles.chikoritaProfilePhoto} />
                  <View style={{flex: 1, paddingLeft: 16}}>
                    <Text style={[styles.sidebarName, {color: primaryColor, fontFamily, fontSize: 18}]}> 
                      {data.basics.fullName}
                    </Text>
                    <Text style={[styles.sidebarTitle, {color: template.textColor, fontFamily, marginBottom: 8, fontSize: 14}]}> 
                      {data.basics.headline}
                    </Text>

                    {/* CONTACTS to the right of photo */}
                    <View style={{flexDirection: 'row', flexWrap: 'wrap'}}>
                      <Text style={[styles.sidebarText, {color: template.textColor, marginRight: 12}]}>📧 {data.basics.email}</Text>
                      <Text style={[styles.sidebarText, {color: template.textColor, marginRight: 12}]}>📞 {data.basics.phone}</Text>
                      <Text style={[styles.sidebarText, {color: template.textColor}]}>📍 {data.basics.location}</Text>
                    </View>

                    {/* PROFILES */}
                    {data.basics.profiles && data.basics.profiles.length > 0 && (
                      <View style={{flexDirection: 'row', flexWrap: 'wrap', marginTop: 8}}>
                        {data.basics.profiles.map((p, idx) => (
                          <View key={idx} style={{marginRight: 16, marginBottom: 6}}>
                            <Text style={[styles.bronzorProfileNetwork, {color: primaryColor, fontFamily}]}>{p.network}</Text>
                            <Text style={[styles.bronzorProfileUsername, {color: template.textColor, fontFamily}]}>{p.username}</Text>
                          </View>
                        ))}
                      </View>
                    )}
                  </View>
                </View>
              ) : null}
              {data.basics.summary && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    PROFESSIONAL SUMMARY
                  </Text>
                  <Text style={[styles.bodyText, {color: template.textColor, fontFamily}]}>
                    {data.basics.summary}
                  </Text>
                </View>
              )}

              {data.experience.length > 0 && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    WORK EXPERIENCE
                  </Text>
                  {data.experience.map((exp) => (
                    <View key={exp.id} style={styles.experienceItem}>
                      <View style={styles.expHeader}>
                        <Text style={[styles.expCompany, {color: template.textColor, fontFamily}]}>
                          {exp.company}
                        </Text>
                        <Text style={[styles.expDate, {color: template.textColor}]}>
                          {exp.startDate} to {exp.current ? 'Present' : exp.endDate}
                        </Text>
                      </View>
                      <Text style={[styles.expPosition, {color: primaryColor, fontFamily}]}>
                        {exp.position}
                      </Text>
                      <Text style={[styles.expLocation, {color: template.textColor, fontFamily}]}>
                        {exp.location}
                      </Text>
                      <View style={styles.expBullets}>
                        {formatDescription(exp.description)}
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {data.education.length > 0 && template.id !== 'gengar' && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    EDUCATION
                  </Text>
                  {data.education.map((edu) => (
                    <View key={edu.id} style={styles.educationItem}>
                      <Text style={[styles.eduSchool, {color: template.textColor, fontFamily}]}>
                        {edu.institution}
                      </Text>
                      <Text style={[styles.eduDegree, {color: primaryColor, fontFamily}]}>
                        {edu.degree}
                      </Text>
                      <Text style={[styles.eduDate, {color: template.textColor}]}>
                        {edu.startDate} to {edu.current ? 'Present' : edu.endDate}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {data.projects && data.projects.length > 0 && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    PROJECTS
                  </Text>
                  {data.projects.map((project) => (
                    <View key={project.id} style={styles.projectItem}>
                      <Text style={[styles.projectName, {color: template.textColor, fontFamily}]}>
                        {project.name}
                      </Text>
                      <Text style={[styles.projectRole, {color: primaryColor, fontFamily}]}>
                        Project Lead
                      </Text>
                      <Text style={[styles.bodyText, {color: template.textColor, fontFamily}]}>
                        {project.description}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {data.education.length > 0 && template.id === 'gengar' && (
                <View style={styles.section}>
                  <Text style={[styles.sectionTitle, {color: primaryColor, fontFamily}]}>
                    EDUCATION
                  </Text>
                  {data.education.map((edu) => (
                    <View key={edu.id} style={styles.educationItem}>
                      <Text style={[styles.eduSchool, {color: template.textColor, fontFamily}]}>
                        {edu.institution}
                      </Text>
                      <Text style={[styles.eduDegree, {color: primaryColor, fontFamily}]}>
                        {edu.degree}
                      </Text>
                      <Text style={[styles.eduDate, {color: template.textColor}]}>
                        {edu.startDate} to {edu.current ? 'Present' : edu.endDate}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  // Default fallback (should not reach here if all templates are covered)
  return null;
};

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    width: '100%',
  },
  container: {
    flex: 1,
    width: '100%',
  },
  previewContent: {
    flexGrow: 1,
    paddingBottom: SPACING.lg,
    width: '100%',
  },

  // TWO COLUMN LAYOUT (Sidebar)
  twoColumnResume: {
    flexDirection: 'row',
    minHeight: 800,
    backgroundColor: '#FFFFFF',
    width: '100%',
  },

  sidebar: {
    width: '35%', // Adjusted width
    padding: SPACING.lg,
  },
  sidebarProfile: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 2,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  sidebarName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
    // textAlign: 'center',
  },
  sidebarTitle: {
    fontSize: FONT_SIZES.sm,
    // textAlign: 'center',
    color: '#555',
  },
  sidebarSection: {
    marginBottom: SPACING.lg,
  },
  sidebarTopBand: {
    padding: SPACING.lg,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  sidebarLowerBand: {
    padding: SPACING.lg,
  },
  sidebarSectionTitle: {
    fontSize: FONT_SIZES.xs,
    fontWeight: 'bold',
    marginBottom: SPACING.sm,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.2)',
    paddingBottom: 4,
  },
  sidebarText: {
    fontSize: FONT_SIZES.xs,
    marginBottom: 6,
    lineHeight: 16,
  },
  sidebarEduDegree: {
    fontSize: FONT_SIZES.xs,
    fontWeight: '600',
    marginBottom: 2,
  },
  sidebarEduSchool: {
    fontSize: 10,
    marginBottom: 2,
  },
  sidebarEduDate: {
    fontSize: 10,
    fontStyle: 'italic',
    marginBottom: 8,
  },
  skillsList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  skillBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  skillBadgeText: {
    fontSize: 10,
    fontWeight: '600',
  },
  mainContent: {
    flex: 1,
    padding: SPACING.lg,
  },

  // SINGLE COLUMN LAYOUT
  singleColumnResume: {
    padding: SPACING.lg,
  },
  // KAKUNA TEMPLATE STYLES (two-column like the reference thumbnail)
  kakunaResume: {
    padding: SPACING.lg,
    minHeight: 1100,
    width: '100%',
  },
  kakunaHeader: {
    alignItems: 'center',
    paddingTop: 8,
    paddingBottom: 10,
  },
  kakunaHeaderAvatar: {
    width: 48,
    height: 48,
    borderRadius: 6,
    marginBottom: 6,
  },
  kakunaHeaderName: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 2,
  },
  kakunaHeaderTitle: {
    fontSize: 11,
    marginBottom: 8,
    opacity: 0.85,
  },
  kakunaContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    rowGap: 4,
    columnGap: 10,
  },
  kakunaContactText: {
    fontSize: 9,
    opacity: 0.9,
  },
  kakunaHr: {
    height: 1,
    backgroundColor: '#C9CDD3',
    marginVertical: 10,
  },
  kakunaHrThin: {
    height: 1,
    backgroundColor: '#D9DDE2',
    marginVertical: 12,
  },
  kakunaSummaryRow: {
    marginBottom: 12,
  },
  kakunaCenteredSectionTitle: {
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '700',
    marginBottom: 6,
  },
  kakunaBodyText: {
    fontSize: 9,
    lineHeight: 14,
  },
  kakunaTwoCol: {
    flexDirection: 'row',
    gap: 14,
  },
  kakunaBottomTwoCol: {
    flexDirection: 'row',
    gap: 14,
  },
  kakunaCol: {
    flex: 1,
  },
  kakunaExpBlock: {
    marginBottom: 10,
  },
  kakunaEduBlock: {
    marginBottom: 10,
  },
  kakunaSmallBlock: {
    marginBottom: 10,
  },
  kakunaCompany: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 1,
  },
  kakunaRole: {
    fontSize: 9,
    fontWeight: '600',
    marginBottom: 1,
  },
  kakunaMeta: {
    fontSize: 9,
    opacity: 0.8,
    marginBottom: 1,
  },
  kakunaBullets: {
    marginTop: 3,
  },
  kakunaLink: {
    fontSize: 9,
    marginTop: 4,
  },
  kakunaSkillsGrid: {
    gap: 8,
  },
  kakunaSkillRow: {
    marginBottom: 6,
  },
  kakunaSkillName: {
    fontSize: 10,
    fontWeight: '700',
    marginBottom: 2,
  },
  header: {
    flexDirection: 'row',
    padding: SPACING.lg,
    borderRadius: BORDER_RADIUS.md,
    marginBottom: SPACING.lg,
    alignItems: 'flex-start',
  },
  headerPhotoContainer: {
    marginRight: SPACING.lg,
  },
  headerPhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
  },
  headerInfo: {
    flex: 1,
  },
  headerName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerTitle: {
    fontSize: FONT_SIZES.lg,
    marginBottom: SPACING.sm,
  },
  headerContact: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  headerContactItem: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
  },

  // SECTIONS
  section: {
    marginBottom: SPACING.xl,
  },
  sectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
    borderBottomWidth: 2,
    paddingBottom: 6,
  },
  bodyText: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 22,
  },

  // EXPERIENCE
  experienceItem: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  expHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  expCompany: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    flex: 1,
  },
  expDate: {
    fontSize: FONT_SIZES.sm,
    fontStyle: 'italic',
  },
  expPosition: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: 4,
  },
  expLocation: {
    fontSize: FONT_SIZES.sm,
    marginBottom: 8,
  },
  expBullets: {
    paddingLeft: 0,
  },
  bulletPoint: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
    marginBottom: 4,
  },

  // EDUCATION
  educationItem: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  eduSchool: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  eduDegree: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: 4,
  },
  eduDate: {
    fontSize: FONT_SIZES.sm,
    fontStyle: 'italic',
  },

  // SKILLS
  skillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.md,
  },
  skillTag: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: BORDER_RADIUS.md,
    borderWidth: 1,
  },
  skillTagText: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '500',
  },

  // PROJECTS
  projectItem: {
    marginBottom: SPACING.lg,
    paddingBottom: SPACING.md,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
  },
  projectName: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  projectRole: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: 6,
  },

  // RHYHORN TEMPLATE STYLES
  rhyhornResume: {
    backgroundColor: '#FFFFFF',
    padding: 20,
    minHeight: 1000,
    width: '100%',
  },
  rhyhornHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
    gap: 16,
  },
  rhyhornHeaderLeft: {
    width: 90,
    height: 90,
  },
  rhyhornHeaderRight: {
    flex: 1,
  },
  rhyhornName: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  rhyhornHeadline: {
    fontSize: 14,
    marginBottom: 12,
  },
  rhyhornProfilePhoto: {
    width: 90,
    height: 90,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#CBD5E1',
  },
  rhyhornContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
  },
  rhyhornContactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 16,
    marginBottom: 4,
  },
  rhyhornContactIcon: {
    fontSize: 12,
    marginRight: 4,
  },
  rhyhornContactText: {
    fontSize: 11,
  },
  rhyhornProfilesSection: {
    marginBottom: 12,
  },
  rhyhornSectionLabel: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 6,
  },
  rhyhornProfilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  rhyhornProfileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 20,
  },
  rhyhornProfileName: {
    fontSize: 10,
    fontWeight: '600',
  },
  rhyhornProfileUrl: {
    fontSize: 10,
  },
  rhyhornDivider: {
    height: 2,
    marginVertical: 12,
  },
  rhyhornSection: {
    marginBottom: 20,
  },
  rhyhornSectionTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    marginBottom: 10,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#CBD5E1',
  },
  rhyhornBodyText: {
    fontSize: 11,
    lineHeight: 18,
  },
  rhyhornSingleColumn: {
    width: '100%',
  },
  rhyhornTwoColumns: {
    flexDirection: 'row',
    gap: 20,
  },
  rhyhornLeftColumn: {
    flex: 2,
  },
  rhyhornRightColumn: {
    flex: 1,
  },
  rhyhornExperienceItem: {
    marginBottom: 16,
  },
  rhyhornExpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  rhyhornExpCompany: {
    fontSize: 12,
    fontWeight: 'bold',
    flex: 1,
  },
  rhyhornExpDate: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  rhyhornExpPosition: {
    fontSize: 11,
    fontWeight: '600',
    marginBottom: 2,
  },
  rhyhornExpLocation: {
    fontSize: 10,
    marginBottom: 6,
  },
  rhyhornExpDescription: {
    paddingLeft: 0,
  },
  rhyhornProjectsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  rhyhornProjectItem: {
    marginBottom: 12,
    flex: 1,
    minWidth: '45%',
  },
  rhyhornProjectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  rhyhornProjectName: {
    fontSize: 11,
    fontWeight: 'bold',
    flex: 1,
  },
  rhyhornProjectType: {
    fontSize: 10,
  },
  rhyhornEduItem: {
    marginBottom: 12,
  },
  rhyhornEduHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 4,
  },
  rhyhornEduSchool: {
    fontSize: 11,
    fontWeight: 'bold',
    flex: 1,
  },
  rhyhornEduLocation: {
    fontSize: 10,
    marginBottom: 2,
  },
  rhyhornEduDegree: {
    fontSize: 10,
    marginBottom: 2,
  },
  rhyhornEduDate: {
    fontSize: 10,
    fontStyle: 'italic',
  },
  rhyhornCertificationsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  rhyhornCertItem: {
    marginBottom: 8,
    flex: 1,
    minWidth: '45%',
  },
  rhyhornCertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  rhyhornCertName: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  rhyhornCertIssuer: {
    fontSize: 10,
    marginBottom: 2,
  },
  rhyhornCertYear: {
    fontSize: 10,
  },
  rhyhornSkillsSection: {
    gap: 12,
  },
  rhyhornSkillGroup: {
    marginBottom: 12,
    minWidth: '30%',
    flex: 1,
  },
  rhyhornSkillCategory: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  rhyhornSkillLevel: {
    fontSize: 10,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  rhyhornSkillList: {
    fontSize: 10,
    lineHeight: 16,
  },
  // Rhyhorn missing small styles
  rhyhornBulletText: {
    fontSize: 11,
    marginBottom: 4,
  },
  rhyhornProfileIcon: {
    fontSize: 12,
    marginRight: 6,
  },
  rhyhornExpWebsite: {
    fontSize: 11,
  },
  rhyhornSkillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  rhyhornReferenceItem: {
    marginBottom: 8,
  },
  rhyhornReferenceName: {
    fontSize: 11,
    fontWeight: '700',
  },
  rhyhornReferenceRole: {
    fontSize: 10,
    color: '#555',
  },
  rhyhornLanguagesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  rhyhornLanguageItem: {
    fontSize: 11,
  },
  rhyhornInterestsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  rhyhornInterestItem: {
    marginRight: 12,
    marginBottom: 8,
  },
  rhyhornInterestName: {
    fontSize: 11,
    fontWeight: '700',
  },
  rhyhornInterestKeywords: {
    fontSize: 11,
    color: '#555',
  },

  // Bronzor styles (basic defaults)
  bronzorResume: {
    padding: SPACING.lg,
    minHeight: 900,
    width: '100%',
  },
  bronzorHeader: {
    paddingVertical: 24,
    paddingHorizontal: SPACING.lg,
  },
  bronzorName: {
    fontSize: 20,
    fontWeight: '700',
  },
  bronzorHeadline: {
    fontSize: 12,
  },
  bronzorContactRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  bronzorContactItem: {
    fontSize: 11,
    marginRight: 12,
  },
  bronzorProfilesSection: {
    marginBottom: 12,
  },
  bronzorSectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    marginBottom: 6,
    borderBottomWidth: 1,
    paddingBottom: 4,
  },
  bronzorProfilesRow: {
    flexDirection: 'row',
    gap: 12,
    flexWrap: 'wrap',
  },
  bronzorProfileItem: {
    marginRight: 8,
  },
  bronzorProfileNetwork: {
    fontWeight: '700',
    fontSize: 12,
  },
  bronzorProfileUsername: {
    fontSize: 11,
    color: '#555',
  },
  bronzorSection: {
    marginBottom: 16,
  },
  bronzorBodyText: {
    fontSize: FONT_SIZES.sm,
    color: '#333',
  },
  bronzorExperienceItem: {
    marginBottom: 12,
  },
  bronzorExpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  bronzorExpCompany: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
  },
  bronzorExpDate: {
    fontSize: FONT_SIZES.xs,
    fontStyle: 'italic',
  },
  bronzorExpPosition: {
    fontSize: FONT_SIZES.sm,
    marginBottom: 4,
  },
  bronzorExpLocation: {
    fontSize: FONT_SIZES.xs,
    color: '#666',
  },
  bronzorExpDescription: {
    marginTop: 6,
  },
  bronzorEduItem: {
    marginBottom: 12,
  },
  bronzorEduHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  bronzorEduSchool: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
  },
  bronzorEduDate: {
    fontSize: FONT_SIZES.xs,
    fontStyle: 'italic',
  },
  bronzorEduDegree: {
    fontSize: FONT_SIZES.sm,
  },
  bronzorProjectItem: {
    marginBottom: 12,
  },
  bronzorProjectName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
  },
  bronzorProjectRole: {
    fontSize: FONT_SIZES.xs,
    color: '#666',
    marginBottom: 6,
  },
  bronzorSkillsSection: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  bronzorSkillGroup: {
    flex: 1,
    marginBottom: 6,
  },
  bronzorSkillCategory: {
    fontWeight: '700',
    fontSize: FONT_SIZES.sm,
    marginBottom: 2,
  },
  bronzorSkillLevel: {
    fontSize: FONT_SIZES.xs,
    fontStyle: 'italic',
    color: '#666',
    marginBottom: SPACING.xs,
  },
  bronzorSkillList: {
    fontSize: FONT_SIZES.sm,
    color: '#333',
  },
  bronzorCertItem: {
    marginBottom: SPACING.lg,
  },
  bronzorCertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 4,
  },
  bronzorCertName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '700',
  },
  bronzorCertYear: {
    fontSize: FONT_SIZES.xs,
    color: '#777',
  },
  bronzorCertIssuer: {
    fontSize: FONT_SIZES.xs,
    color: '#555',
  },

  // CHIKORITA small profile photo used inside main content
  chikoritaProfilePhoto: {
    width: 72,
    height: 72,
    borderRadius: 36,
    marginRight: 12,
  },

  // ONYX TEMPLATE STYLES
  onyxResume: {
    backgroundColor: '#FFFFFF',
    padding: 18,
    minHeight: 1100,
    width: '100%',
  },
  onyxHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
    gap: 16,
  },
  onyxPhotoContainer: {
    width: 90,
    height: 90,
  },
  onyxPhoto: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 2,
    borderColor: '#dc2626',
  },
  onyxHeaderRight: {
    flex: 1,
  },
  onyxName: {
    fontSize: 26,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  onyxHeadline: {
    fontSize: 13,
    marginBottom: 10,
  },
  onyxContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 6,
    gap: 12,
  },
  onyxContactText: {
    fontSize: 10,
  },
  onyxProfilesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 8,
    gap: 12,
  },
  onyxProfileBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  onyxProfileIcon: {
    fontSize: 10,
  },
  onyxProfileText: {
    fontSize: 10,
  },
  onyxDivider: {
    height: 1,
    marginVertical: 12,
  },
  onyxSection: {
    marginBottom: 18,
  },
  onyxSectionTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    paddingBottom: 2,
  },
  onyxBodyText: {
    fontSize: 11,
    lineHeight: 18,
  },
  onyxExperienceItem: {
    marginBottom: 14,
  },
  onyxExpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 6,
  },
  onyxExpLeft: {
    flex: 1,
  },
  onyxExpCompany: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  onyxExpPosition: {
    fontSize: 11,
    marginBottom: 2,
  },
  onyxExpLocation: {
    fontSize: 10,
  },
  onyxExpDate: {
    fontSize: 10,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  onyxExpDescription: {
    paddingLeft: 0,
  },
  onyxEduItem: {
    marginBottom: 12,
  },
  onyxEduHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  onyxEduLeft: {
    flex: 1,
  },
  onyxEduSchool: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  onyxEduDegree: {
    fontSize: 11,
    marginBottom: 2,
  },
  onyxEduField: {
    fontSize: 10,
  },
  onyxEduDate: {
    fontSize: 10,
    fontStyle: 'italic',
    textAlign: 'right',
  },
  onyxProjectItem: {
    marginBottom: 12,
  },
  onyxProjectName: {
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  onyxProjectRole: {
    fontSize: 10,
    marginBottom: 4,
  },
  onyxCertGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  onyxCertItem: {
    flex: 1,
    minWidth: '45%',
    marginBottom: 8,
  },
  onyxCertHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  onyxCertName: {
    fontSize: 11,
    fontWeight: '600',
    flex: 1,
  },
  onyxCertYear: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  onyxCertIssuer: {
    fontSize: 10,
  },
  onyxSkillsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 16,
  },
  onyxSkillGroup: {
    flex: 1,
    minWidth: '30%',
    marginBottom: 8,
  },
  onyxSkillCategory: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  onyxSkillLevel: {
    fontSize: 9,
    fontStyle: 'italic',
    marginBottom: 4,
  },
  onyxSkillList: {
    fontSize: 10,
    lineHeight: 16,
  },
  
  // AZURILL TEMPLATE STYLES
  azurillHeaderSection: {
    paddingVertical: SPACING.xl,
    paddingHorizontal: SPACING.lg,
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
  },
  azurillHeaderPhoto: {
    width: 80,
    height: 80,
    borderRadius: 40,
    marginBottom: SPACING.md,
    borderWidth: 3,
  },
  azurillHeaderName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: SPACING.xs,
  },
  azurillHeaderHeadline: {
    fontSize: FONT_SIZES.md,
    color: '#555',
    marginBottom: SPACING.lg,
    textAlign: 'center',
  },
  azurillContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: SPACING.lg,
    marginBottom: SPACING.xs,
  },
  azurillContactItem: {
    fontSize: FONT_SIZES.sm,
    display: 'flex',
    alignItems: 'center',
  },
  azurillColumns: {
    flexDirection: 'row',
    flex: 1,
  },
  azurillSidebar: {
    width: '40%',
    padding: SPACING.lg,
  },
  azurillSection: {
    marginBottom: SPACING.xl,
  },
  azurillSectionTitle: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
    marginBottom: SPACING.md,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  azurillProfileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: SPACING.md,
    gap: SPACING.sm,
  },
  azurillProfileIcon: {
    fontSize: 20,
  },
  azurillProfileNetwork: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  azurillProfileLabel: {
    fontSize: FONT_SIZES.xs,
    color: '#666',
  },
  azurillSkillGroup: {
    marginBottom: SPACING.lg,
  },
  azurillSkillCategory: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
    marginBottom: SPACING.xs,
  },
  azurillSkillLevel: {
    fontSize: FONT_SIZES.xs,
    fontStyle: 'italic',
    color: '#555',
    marginBottom: SPACING.sm,
  },
  azurillKeywords: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  azurillKeywordBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 15,
  },
  azurillKeywordText: {
    fontSize: FONT_SIZES.xs,
    color: 'white',
    fontWeight: '600',
  },
  azurillCertItem: {
    marginBottom: SPACING.lg,
  },
  azurillCertName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
  },
  azurillCertIssuer: {
    fontSize: FONT_SIZES.xs,
    color: '#444',
  },
  azurillCertDate: {
    fontSize: FONT_SIZES.xs,
    color: '#666',
    marginTop: 2,
  },
  azurillMainContent: {
    flex: 1,
    padding: SPACING.lg,
  },
  azurillMainSection: {
    marginBottom: SPACING.xl,
  },
  azurillMainSectionTitle: {
    fontSize: FONT_SIZES.lg,
    fontWeight: 'bold',
    marginBottom: SPACING.sm,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  azurillSectionDivider: {
    height: 1.5,
    marginBottom: SPACING.lg,
  },
  azurillExpItem: {
    marginBottom: SPACING.lg,
    paddingLeft: SPACING.lg,
    borderLeftWidth: 2,
  },
  azurillExpHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: 2,
  },
  azurillExpCompany: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
  },
  azurillExpDate: {
    fontSize: FONT_SIZES.xs,
    fontStyle: 'italic',
    color: '#555',
  },
  azurillExpPosition: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
       marginBottom: 2,
  },
  azurillExpLocation: {
    fontSize: FONT_SIZES.xs,
    color: '#666',
    marginBottom: SPACING.sm,
  },
  azurillExpDescription: {
    // Already handled by formatDescription and bulletPoint style
  },
  azurillEduItem: {
    marginBottom: SPACING.md,
  },
  azurillEduSchool: {
    fontSize: FONT_SIZES.md,
    fontWeight: 'bold',
  },
  azurillEduDegree: {
    fontSize: FONT_SIZES.sm,
    fontWeight: '600',
  },
  azurillEduLocation: {
    fontSize: FONT_SIZES.xs,
    color: '#666',
  },
  azurillEduDate: {
    fontSize: FONT_SIZES.xs,
    fontStyle: 'italic',
    color: '#555',
    marginTop: 2,
  },
  azurillResume: {
    width: '100%',
    minHeight: 1100,
    backgroundColor: '#FFF',
  },
  azurillProjectItem: {
    marginBottom: SPACING.lg,
  },
  azurillProjectName: {
    fontSize: FONT_SIZES.sm,
    fontWeight: 'bold',
  },
  azurillProjectRole: {
    fontSize: FONT_SIZES.xs,
    color: '#444',
    marginBottom: 4,
  },
  azurillBodyText: {
    fontSize: FONT_SIZES.sm,
    lineHeight: 20,
  },
  azurillSmallText: {
    fontSize: FONT_SIZES.xs,
    lineHeight: 16,
  },

  // GENGAR TEMPLATE STYLES
  gengarProfilePhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignSelf: 'center',
    marginBottom: 12,
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },

  gengarHeader: {
    paddingVertical: 18,
    paddingHorizontal: 12,
    alignItems: 'center',
    marginBottom: 12,
  },
  gengarHeaderName: {
    fontSize: 20,
    fontWeight: '700',
  },
  gengarHeaderHeadline: {
    fontSize: FONT_SIZES.sm,
    marginTop: 4,
  },

  // PIKACHU TEMPLATE STYLES
  pikachuPage: {
    backgroundColor: '#FFFFFF',
    minHeight: 1000,
    width: '100%',
    padding: 24,
  },
  pikachuContainer: {
    flex: 1,
    flexDirection: 'row',
  },
  pikachuSidebar: {
    width: '32%',
    paddingRight: 16,
    paddingTop: 8,
  },
  pikachuMain: {
    width: '68%',
    paddingLeft: 0,
    paddingTop: 8,
  },
  pikachuPhotoContainer: {
    width: 100,
    height: 100,
    borderRadius: 4,
    marginBottom: 24,
    overflow: 'hidden',
  },
  pikachuPhoto: {
    width: 100,
    height: 100,
  },
  pikachuSidebarSection: {
    marginBottom: 24,
  },
  pikachuSectionTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    textTransform: 'uppercase',
    borderBottomWidth: 1,
    paddingBottom: 4,
    marginBottom: 8,
  },
  pikachuProfileItem: {
    marginBottom: 4,
  },
  pikachuProfileLink: {
    fontSize: 11,
    fontWeight: 'bold',
  },
  pikachuSkillItem: {
    marginBottom: 10,
  },
  pikachuSkillName: {
    fontSize: 11,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  pikachuSkillDesc: {
    fontSize: 10,
    color: '#555',
  },
  pikachuHeaderBox: {
    padding: 20,
    borderRadius: 4,
    marginBottom: 24,
  },
  pikachuHeaderName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 4,
  },
  pikachuHeaderHeadline: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.9)',
    marginBottom: 8,
  },
  pikachuHeaderDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.5)',
    marginVertical: 10,
  },
  pikachuContactRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  pikachuContactItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 4,
  },
  pikachuContactIcon: {
    fontSize: 10,
    color: 'white',
    marginRight: 4,
  },
  pikachuContactText: {
    fontSize: 10,
    color: 'white',
  },
  pikachuSection: {
    marginBottom: 20,
  },
  pikachuBodyText: {
    fontSize: 11,
    lineHeight: 16,
    color: '#333',
  },
  pikachuExperienceItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  pikachuItemLeft: {
    flex: 1,
    paddingRight: 12,
  },
  pikachuItemRight: {
    width: 80,
    alignItems: 'flex-end',
  },
  pikachuItemTitle: {
    fontSize: 13,
    fontWeight: 'bold',
    color: '#000',
  },
  pikachuItemSubtitle: {
    fontSize: 12,
    color: '#333',
    marginBottom: 4,
  },
  pikachuItemDesc: {
    marginTop: 4,
  },
  pikachuItemDescText: {
    fontSize: 11,
    color: '#333',
    lineHeight: 16,
    marginTop: 4,
  },
  pikachuItemDate: {
    fontSize: 11,
    fontWeight: 'bold',
    color: '#000',
    textAlign: 'right',
  },
  pikachuItemLocation: {
    fontSize: 11,
    color: '#666',
    marginTop: 2,
    textAlign: 'right',
  },

  // DITTO TEMPLATE STYLES
  dittoResume: {
    backgroundColor: '#FFFFFF',
    minHeight: 1000,
    width: '100%',
  },
  dittoHeader: {
    paddingVertical: 24,
    paddingHorizontal: 24,
    marginBottom: -50, // Overlap with content
    zIndex: 1,
    alignItems: 'center', // Center content
  },
  dittoName: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  dittoHeadline: {
    fontSize: 16,
    fontWeight: 'normal',
  },
  dittoContentWrapper: {
    flexDirection: 'row',
    paddingHorizontal: 24,
    paddingTop: 60, // Space for overlapping header
    gap: 20,
  },
  dittoSidebar: {
    width: '35%',
    paddingTop: 10, // Adjust to align with main content
  },
  dittoMainContent: {
    flex: 1,
  },
  dittoProfilePhoto: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignSelf: 'center',
    marginBottom: 16,
    borderWidth: 4, // Thicker border
    borderColor: '#FFFFFF',
    elevation: 5, // Add shadow for depth
    shadowColor: '#000',
    shadowOffset: {width: 0, height: 2},
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  dittoSidebarSection: {
    marginBottom: 20,
  },
  dittoSidebarTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
    borderBottomWidth: 2,
    paddingBottom: 4,
    color: '#000000', // Black color for sidebar titles
    borderBottomColor: '#0087A4', // Match primary color
  },
  dittoProfileItem: {
    marginBottom: 8,
  },
  dittoProfileNetwork: {
    fontWeight: 'bold',
    fontSize: 13,
  },
  dittoProfileLabel: {
    fontSize: 12,
    color: '#555',
  },
  dittoProfileUsername: {
    fontSize: 12,
    color: '#555',
  },
  dittoSkillItem: {
    marginBottom: 8,
  },
  dittoSkillName: {
    fontWeight: 'bold',
    fontSize: 13,
  },
  dittoSkillLevel: {
    fontSize: 12,
    color: '#555',
  },
  dittoCertItem: {
    marginBottom: 8,
  },
  dittoCertName: {
    fontWeight: 'bold',
    fontSize: 13,
  },
  dittoCertIssuer: {
    fontSize: 12,
    color: '#555',
  },
  dittoCertYear: {
    fontSize: 11,
    color: '#777',
  },
  dittoContactSection: {
    marginBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5E5',
    paddingBottom: 12,
  },
  dittoContactItem: {
    fontSize: 12,
    marginBottom: 4,
  },
  dittoMainSection: {
    marginBottom: 20,
  },
  dittoMainTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
    borderBottomWidth: 2,
    paddingBottom: 4,
  },
  dittoExperienceItem: {
    marginBottom: 16,
  },
  
  // NOSEPASS STYLES
  nosepassPage: {
    padding: 30, // mobile version needs less padding than PDF
    flex: 1,
  },
  nosepassRow: {
    flexDirection: 'row',
    marginBottom: 16,
    // position: 'relative' // RN doesn't support relative on row exactly like CSS for elements inside easily without absolute positioning children
  },
  nosepassHeaderRow: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  nosepassColLeft: {
    width: 100, // Reduced from 160px for mobile width
    paddingRight: 10,
    justifyContent: 'flex-start',
  },
  nosepassColLeftText: {
    fontSize: 10,
    fontWeight: 'bold',
    textAlign: 'right',
  },
  nosepassColRight: {
    flex: 1,
  },
  nosepassPhoto: {
    width: 60,
    height: 60,
    borderRadius: 6,
    marginRight: 16,
  },
  nosepassName: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#000',
    marginBottom: 4,
  },
  nosepassHeadline: {
    fontSize: 14,
    color: '#333',
    marginBottom: 8,
    fontWeight: '500',
  },
  nosepassContactInfo: {
    marginTop: 4,
  },
  nosepassContactText: {
    fontSize: 10,
    color: '#444',
    marginBottom: 2,
  },
  nosepassSection: {
    flexDirection: 'row',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  nosepassSectionTitleWithMarker: {
    // Container for title and marker is implicit in row
  },
  nosepassMarkerBox: {
    width: 8,
    height: 8,
    position: 'absolute',
    right: 0,
    top: -4, // Overlap the border
  },
  nosepassEntryRow: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  nosepassEntryDate: {
    width: 80,
    paddingRight: 8,
    fontSize: 10,
    fontWeight: '600',
  },
  nosepassEntryContent: {
    flex: 1,
  },
  nosepassEntryTitle: {
    fontSize: 12,
    fontWeight: 'bold',
    color: '#000',
  },
  nosepassEntrySubtitle: {
    fontSize: 11,
    color: '#444',
    fontWeight: '500',
    marginBottom: 2,
  },
  nosepassEntryDesc: {
    fontSize: 10,
    color: '#333',
    marginTop: 2,
  },
  nosepassProfileItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginRight: 12,
    marginBottom: 4,
  },
});

export default ResumePreview;
