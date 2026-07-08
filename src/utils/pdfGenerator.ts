import {generatePDF} from 'react-native-html-to-pdf';
import {ResumeData} from '../types';
import {ResumeTemplate} from '../constants/templates';
import {Platform} from 'react-native';
import Share from 'react-native-share';
import ReactNativeBlobUtil from 'react-native-blob-util';

const generateHTMLContent = (
  data: ResumeData,
  template: ResumeTemplate,
  customColor?: string,
  customFont?: string,
): string => {
  const primaryColor = customColor || template.primaryColor;
  const fontFamily = customFont || template.fontFamily;
  const accentColor = template.accentColor;

  // Base styles for all templates
  const baseStyles = `
    @page {
      margin: 40px;
    }
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
    }
    body {
      font-family: ${fontFamily}, 'Arial', sans-serif;
      color: #333;
      line-height: 1.6;
      background: white;
    }
    .container {
      max-width: 850px;
      margin: 0 auto;
      background: white;
    }
  `;

  // Special handling for Onyx template
  if (template.id === 'onyx') {
    return generateOnyxLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  }

  // Special handling for Pikachu template
  if (template.id === 'pikachu') {
    return generatePikachuLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  }

  // Special handling for Rhyhorn template
  if (template.id === 'rhyhorn') {
    return generateRhyhornLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  }

  // Special handling for Nosepass template
  if (template.id === 'nosepass') {
    return generateNosepassLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  }

  // Generate layout based on template style
  if (template.layout === 'sidebar-left' || template.layout === 'sidebar-right') {
    return generateSidebarLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  } else if (template.layout === 'two-column') {
    return generateModernLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  } else {
    return generateClassicLayout(data, template, primaryColor, fontFamily, accentColor, baseStyles);
  }
};

const generatePikachuLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  // Extract picture URL from either string or object format
  const getPictureUrl = (picture: any): string => {
    if (!picture) return '';
    if (typeof picture === 'string') return picture;
    if (typeof picture === 'object' && picture.url) return picture.url;
    return '';
  };
  const pictureUrl = getPictureUrl(data.basics.picture);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
    .pikachu-container {
      display: flex;
      flex-direction: row;
      max-width: 850px;
      margin: 0 auto;
      min-height: 1000px;
      background: white;
      padding: 50px; 
    }
    .sidebar {
      width: 32%;
      padding-right: 24px;
      padding-top: 10px;
      padding-bottom: 32px;
    }
    .main {
      width: 68%;
      padding-left: 0;
      padding-top: 10px;
      padding-bottom: 32px;
    }
    .header-box {
      background-color: ${primaryColor};
      color: white; 
      padding: 24px 28px;
      border-radius: 4px;
      margin-bottom: 24px;
    }
    .header-name {
      font-size: 24px;
      font-weight: bold;
      margin-bottom: 10px;
    }
    .header-headline {
      font-size: 14px;
      opacity: 0.9;
    }
    .header-divider {
      border: 0;
      border-top: 1px solid rgba(255,255,255,0.5);
      margin: 12px 0;
    }
    .contact-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px 16px;
      font-size: 13px;
    }
    .contact-item {
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .contact-item a {
      color: white;
      text-decoration: none;
    }
    .section {
        margin-bottom: 24px;
    }
    .section-title {
        font-weight: bold;
        font-size: 14px;
        border-bottom: 1px solid ${primaryColor};
        padding-bottom: 6px;
        margin-bottom: 12px;
        color: #000;
        text-transform: uppercase;
    }
    .sidebar-section {
        margin-bottom: 24px;
    }
    .photo-container {
        margin-bottom: 24px;
        width: 140px;
        height: 140px;
        border-radius: 4px;
        overflow: hidden;
    }
    .photo-container img {
        width: 100%;
        height: 100%;
        object-fit: cover;
    }
    .profile-item {
        margin-bottom: 6px;
        font-size: 13px;
        display: flex;
        flex-direction: column;
    }
    .profile-link {
        text-decoration: none;
        color: ${primaryColor};
        font-weight: bold;
    }
    .skill-item {
        margin-bottom: 12px;
    }
    .skill-name {
        font-weight: bold;
        font-size: 13px;
        margin-bottom: 2px;
    }
    .skill-desc {
        font-size: 12px;
        color: #555;
    }
    .experience-item, .education-item, .project-item {
        margin-bottom: 20px;
        display: flex;
        justify-content: space-between;
    }
    .item-left {
        flex: 1;
        padding-right: 16px;
    }
    .item-right {
        text-align: right;
        min-width: 120px;
    }
    .item-title {
        font-weight: bold;
        font-size: 14px;
        color: #000;
    }
    .item-subtitle {
        font-size: 14px;
        color: #333;
        margin-top: 2px;
    }
    .item-date {
        font-weight: bold;
        font-size: 13px;
        color: #000;
    }
    .item-location {
        font-size: 13px;
        color: #666;
        margin-top: 2px;
    }
    .item-description {
        margin-top: 8px;
        font-size: 13px;
        color: #333;
    }
    .item-description ul {
        list-style-type: none;
        padding-left: 0;
    }
    .item-description li {
        margin-bottom: 4px;
        padding-left: 12px;
        position: relative;
    }
    .item-description li:before {
        content: "•";
        position: absolute;
        left: 0;
        top: 0;
        color: ${primaryColor};
    }
    body {
        font-size: 13.8px;
    }
    a { color: inherit; text-decoration: none; }
  </style>
</head>
<body>
  <div class="pikachu-container">
    <div class="sidebar">
       ${pictureUrl ? `
       <div class="photo-container">
         <img src="${pictureUrl}" alt="Profile" />
       </div>
       ` : ''}
       
       ${data.basics.profiles && data.basics.profiles.length > 0 ? `
         <div class="sidebar-section">
            <div class="section-title">Profiles</div>
            ${data.basics.profiles.map(p => `
                <div class="profile-item">
                    <div style="display: flex; align-items: center; gap: 6px;">
                        <span>${p.network === 'LinkedIn' ? '🔗' : '🌐'}</span>
                        ${p.url ? `<a href="${p.url}" target="_blank" class="profile-link">${p.username}</a>` : `<span>${p.username}</span>`}
                    </div>
                </div>
            `).join('')}
         </div>
       ` : ''}
       
       ${data.skills && data.skills.length > 0 ? `
         <div class="sidebar-section">
            <div class="section-title">Skills</div>
            ${data.skills.map(skill => `
                <div class="skill-item">
                    <div class="skill-name">${skill.name}</div>
                    ${skill.level ? `<div class="skill-desc">${skill.level}</div>` : ''}
                    ${skill.keywords && skill.keywords.length > 0 ? `<div class="skill-desc" style="margin-top:2px;">${skill.keywords.join(', ')}</div>` : ''}
                </div>
            `).join('')}
         </div>
       ` : ''}

       ${data.certifications && data.certifications.length > 0 ? `
         <div class="sidebar-section">
            <div class="section-title">Certifications</div>
            ${data.certifications.map(cert => `
                <div class="skill-item">
                    <div class="skill-name">${cert.name}</div>
                    <div class="skill-desc">${cert.issuer}</div>
                    ${cert.date ? `<div class="skill-desc" style="font-size:11px;">${cert.date}</div>` : ''}
                </div>
            `).join('')}
         </div>
       ` : ''}

       ${data.languages && data.languages.length > 0 ? `
         <div class="sidebar-section">
            <div class="section-title">Languages</div>
            ${data.languages.map(lang => {
               const name = typeof lang === 'string' ? lang : lang.name;
               const desc = typeof lang === 'string' ? '' : lang.description;
               return `
                <div class="skill-item">
                    <div class="skill-name">${name}</div>
                    ${desc ? `<div class="skill-desc">${desc}</div>` : ''}
                </div>
            `}).join('')}
         </div>
       ` : ''}
       
       ${data.interests && data.interests.length > 0 ? `
         <div class="sidebar-section">
            <div class="section-title">Interests</div>
            ${data.interests.map(int => `
                <div class="skill-item">
                    <div class="skill-name">${int.name}</div>
                    ${int.keywords ? `<div class="skill-desc">${int.keywords.join(', ')}</div>` : ''}
                </div>
            `).join('')}
         </div>
       ` : ''}
    </div>

    <div class="main">
        <div class="header-box">
             <div class="header-name">${data.basics.fullName}</div>
             <div class="header-headline">${data.basics.headline}</div>
             <hr class="header-divider" />
             <div class="contact-row">
                ${data.basics.location ? `<div class="contact-item"><span>📍</span> <span>${data.basics.location}</span></div>` : ''}
                ${data.basics.phone ? `<div class="contact-item"><span>📞</span> <a href="tel:${data.basics.phone}">${data.basics.phone}</a></div>` : ''}
                ${data.basics.email ? `<div class="contact-item"><span>📧</span> <a href="mailto:${data.basics.email}">${data.basics.email}</a></div>` : ''}
                ${data.basics.website ? `<div class="contact-item"><span>🔗</span> <a href="${data.basics.website}" target="_blank">${data.basics.website}</a></div>` : ''}
             </div>
        </div>
        
        ${data.basics.summary ? `
        <div class="section">
           <div class="section-title">Summary</div>
           <div class="item-description">${data.basics.summary}</div>
        </div>` : ''}
        
        ${data.experience && data.experience.length > 0 ? `
        <div class="section">
           <div class="section-title">Experience</div>
           ${data.experience.map(exp => `
             <div class="experience-item">
                <div class="item-left">
                    <div style="display:flex; align-items:center; gap:6px;">
                         <div class="item-title" style="font-size: 15px;">${exp.company}</div>
                         ${exp.website ? `<a href="${exp.website}" target="_blank" style="color:${primaryColor}; font-size:12px;">🔗</a>` : ''}
                    </div>
                    <div class="item-subtitle">${exp.position}</div>
                     <div class="item-description">
                      ${exp.description
                        .split('\n')
                        .map(line => line.trim().startsWith('•') ? `<li>${line.trim().substring(1).trim()}</li>` : `<li>${line.trim()}</li>`)
                        .join('')}
                     </div>
                </div>
                <div class="item-right">
                    <div class="item-date">${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}</div>
                    <div class="item-location">${exp.location}</div>
                </div>
             </div>
           `).join('')}
        </div>` : ''}
        
        ${data.education && data.education.length > 0 ? `
        <div class="section">
           <div class="section-title">Education</div>
           ${data.education.map(edu => `
             <div class="education-item">
                <div class="item-left">
                    <div class="item-title" style="font-size: 15px;">${edu.institution}</div>
                    <div class="item-subtitle">${edu.degree}, ${edu.field}</div>
                     ${edu.description ? `<div class="item-description">${edu.description}</div>` : ''}
                </div>
                <div class="item-right">
                    <div class="item-date">${edu.startDate} - ${edu.current ? 'Present' : edu.endDate}</div>
                    <div class="item-location">${edu.location}</div>
                </div>
             </div>
           `).join('')}
        </div>` : ''}
        
        ${data.projects && data.projects.length > 0 ? `
        <div class="section">
           <div class="section-title">Projects</div>
            ${data.projects.map(proj => `
             <div class="project-item">
                <div class="item-left">
                    <div style="display:flex; align-items:center; gap:6px;">
                        <div class="item-title">${proj.name}</div>
                        ${proj.url ? `<a href="${proj.url}" target="_blank" style="color:${primaryColor};font-size:12px;">🔗</a>` : ''}
                    </div>
                    ${proj.role ? `<div class="item-subtitle">${proj.role}</div>` : ''}
                    <div class="item-description">${proj.description}</div>
                </div>
                <div class="item-right">
                    ${proj.dateRange ? `<div class="item-date">${proj.dateRange}</div>` : ''}
                </div>
             </div>
           `).join('')}
        </div>` : ''}

    </div>
  </div>
</body>
</html>
  `;
};

const generateOnyxLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
    .resume {
      padding: 40px;
      max-width: 850px;
      margin: 0 auto;
    }
    .header {
      display: flex;
      gap: 30px;
      margin-bottom: 20px;
      align-items: flex-start;
    }
    .photo-container {
      flex-shrink: 0;
    }
    .photo {
      width: 140px;
      height: 140px;
      border-radius: 50%;
      object-fit: cover;
      border: 4px solid ${primaryColor};
    }
    .header-right {
      flex: 1;
    }
    .name {
      font-size: 32px;
      font-weight: bold;
      color: ${primaryColor};
      margin-bottom: 8px;
      line-height: 1.2;
    }
    .headline {
      font-size: 16px;
      color: #000;
      margin-bottom: 15px;
      font-weight: 500;
    }
    .contact-row {
      display: flex;
      gap: 25px;
      margin-bottom: 8px;
      flex-wrap: wrap;
    }
    .contact-text {
      font-size: 12px;
      color: ${primaryColor};
    }
    .profiles-row {
      display: flex;
      gap: 15px;
      margin-top: 12px;
      flex-wrap: wrap;
    }
    .profile-badge {
      font-size: 11px;
      color: ${primaryColor};
    }
    .divider {
      height: 3px;
      background: ${primaryColor};
      margin: 20px 0;
    }
    .section {
      margin-bottom: 25px;
    }
    .section-title {
      font-size: 18px;
      font-weight: bold;
      color: ${primaryColor};
      margin-bottom: 15px;
      text-transform: uppercase;
      letter-spacing: 1px;
    }
    .body-text {
      font-size: 13px;
      line-height: 1.6;
      color: #000;
      margin-bottom: 10px;
    }
    .experience-item {
      margin-bottom: 20px;
    }
    .exp-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .exp-left {
      flex: 1;
    }
    .exp-company {
      font-size: 15px;
      font-weight: bold;
      color: #000;
      margin-bottom: 4px;
    }
    .exp-position {
      font-size: 14px;
      color: #000;
      font-weight: 500;
      margin-bottom: 2px;
    }
    .exp-location {
      font-size: 12px;
      color: #555;
    }
    .exp-date {
      font-size: 12px;
      color: #000;
      white-space: nowrap;
    }
    .exp-description {
      margin-top: 8px;
    }
    .bullet-point {
      font-size: 12px;
      line-height: 1.6;
      color: #000;
      margin-bottom: 4px;
      padding-left: 18px;
      position: relative;
    }
    .bullet-point:before {
      content: "•";
      position: absolute;
      left: 0;
      color: ${primaryColor};
    }
    .edu-item {
      margin-bottom: 18px;
    }
    .edu-header {
      display: flex;
      justify-content: space-between;
    }
    .edu-left {
      flex: 1;
    }
    .edu-school {
      font-size: 15px;
      font-weight: bold;
      color: #000;
      margin-bottom: 4px;
    }
    .edu-degree {
      font-size: 14px;
      color: #000;
      margin-bottom: 2px;
    }
    .edu-field {
      font-size: 13px;
      color: #555;
    }
    .edu-date {
      font-size: 12px;
      color: #000;
      white-space: nowrap;
    }
    .project-item {
      margin-bottom: 18px;
    }
    .project-name {
      font-size: 15px;
      font-weight: bold;
      color: #000;
      margin-bottom: 4px;
    }
    .project-role {
      font-size: 13px;
      color: #555;
      margin-bottom: 8px;
    }
    .cert-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
    }
    .cert-item {
      margin-bottom: 10px;
    }
    .cert-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 4px;
    }
    .cert-name {
      font-size: 13px;
      font-weight: bold;
      color: #000;
    }
    .cert-year {
      font-size: 12px;
      color: #555;
    }
    .cert-issuer {
      font-size: 12px;
      color: #555;
    }
    .skills-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 15px;
    }
    .skill-group {
      margin-bottom: 12px;
    }
    .skill-category {
      font-size: 13px;
      font-weight: bold;
      color: #000;
      margin-bottom: 4px;
    }
    .skill-level {
      font-size: 11px;
      color: #555;
      margin-bottom: 4px;
    }
    .skill-list {
      font-size: 12px;
      color: #000;
      line-height: 1.4;
    }
  </style>
</head>
<body>
  <div class="resume">
    <!-- HEADER -->
    <div class="header">
      <div class="photo-container">
        ${data.basics.picture 
          ? `<img src="${data.basics.picture}" class="photo" alt="Profile" />`
          : `<div class="photo" style="background: ${accentColor}; display: flex; align-items: center; justify-content: center; font-size: 48px; color: ${primaryColor};">👤</div>`
        }
      </div>
      <div class="header-right">
        <div class="name">${data.basics.fullName}</div>
        <div class="headline">${data.basics.headline}</div>
        <div class="contact-row">
          <span class="contact-text">📍 ${data.basics.location}</span>
          <span class="contact-text">📞 ${data.basics.phone}</span>
        </div>
        <div class="contact-row">
          <span class="contact-text">📧 ${data.basics.email}</span>
          ${data.basics.website ? `<span class="contact-text">🌐 ${data.basics.website}</span>` : ''}
        </div>
        ${
          data.basics.profiles && data.basics.profiles.length > 0
            ? `
        <div class="profiles-row">
          ${data.basics.profiles
            .map(
              profile =>
                `<span class="profile-badge">${profile.network === 'LinkedIn' ? '🔗' : '💻'} ${profile.username}</span>`,
            )
            .join('')}
        </div>
        `
            : ''
        }
      </div>
    </div>

    <!-- DIVIDER -->
    <div class="divider"></div>

    <!-- SUMMARY -->
    ${
      data.basics.summary
        ? `
    <div class="section">
      <div class="section-title">Summary</div>
      <div class="body-text">${data.basics.summary}</div>
    </div>
    `
        : ''
    }

    <!-- EXPERIENCE -->
    ${
      data.experience.length > 0
        ? `
    <div class="section">
      <div class="section-title">Experience</div>
      ${data.experience
        .map(
          exp => `
      <div class="experience-item">
        <div class="exp-header">
          <div class="exp-left">
            <div class="exp-company">${exp.company}</div>
            <div class="exp-position">${exp.position}</div>
            ${exp.location ? `<div class="exp-location">${exp.location}</div>` : ''}
          </div>
          <div class="exp-date">${exp.startDate} to ${exp.current ? 'Present' : exp.endDate}</div>
        </div>
        <div class="exp-description">
          ${exp.description
            .split('\n')
            .map(line => `<div class="bullet-point">${line.trim().replace(/^•\s*/, '')}</div>`)
            .join('')}
        </div>
      </div>
      `,
        )
        .join('')}
    </div>
    `
        : ''
    }

    <!-- EDUCATION -->
    ${
      data.education.length > 0
        ? `
    <div class="section">
      <div class="section-title">Education</div>
      ${data.education
        .map(
          edu => `
      <div class="edu-item">
        <div class="edu-header">
          <div class="edu-left">
            <div class="edu-school">${edu.institution}</div>
            <div class="edu-degree">${edu.degree}</div>
            <div class="edu-field">${edu.field}</div>
          </div>
          <div class="edu-date">${edu.startDate} to ${edu.current ? 'Present' : edu.endDate}</div>
        </div>
      </div>
      `,
        )
        .join('')}
    </div>
    `
        : ''
    }

    <!-- PROJECTS -->
    ${
      data.projects && data.projects.length > 0
        ? `
    <div class="section">
      <div class="section-title">Projects</div>
      ${data.projects
        .map(
          project => `
      <div class="project-item">
        <div class="project-name">${project.name}</div>
        <div class="project-role">${project.role || 'Project Lead'}</div>
        <div class="body-text">${project.description}</div>
      </div>
      `,
        )
        .join('')}
    </div>
    `
        : ''
    }

    <!-- CERTIFICATIONS -->
    ${
      data.certifications && data.certifications.length > 0
        ? `
    <div class="section">
      <div class="section-title">Certifications</div>
      <div class="cert-grid">
        ${data.certifications
          .map(
            cert => `
        <div class="cert-item">
          <div class="cert-header">
            <span class="cert-name">${cert.name}</span>
            <span class="cert-year">${cert.year}</span>
          </div>
          <div class="cert-issuer">${cert.issuer}</div>
        </div>
        `,
          )
          .join('')}
      </div>
    </div>
    `
        : ''
    }

    <!-- SKILLS -->
    ${
      data.skills.length > 0
        ? `
    <div class="section">
      <div class="section-title">Skills</div>
      <div class="skills-grid">
        ${data.skills
          .map(
            skill => `
        <div class="skill-group">
          <div class="skill-category">${skill.name}</div>
          <div class="skill-level">${skill.level}</div>
          ${
            skill.keywords && skill.keywords.length > 0
              ? `<div class="skill-list">${skill.keywords.join(', ')}</div>`
              : ''
          }
        </div>
        `,
          )
          .join('')}
      </div>
    </div>
    `
        : ''
    }

    <!-- REFERENCES -->
    ${
      data.references && data.references.length > 0
        ? `
    <div class="section">
      <div class="section-title">References</div>
      ${data.references.map(ref => `<div class="body-text">${ref.name}</div>`).join('')}
    </div>
    `
        : ''
    }
  </div>
</body>
</html>
  `;
};

const generateSidebarLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
    .resume {
      display: flex;
      min-height: 100vh;
    }
    .sidebar {
      width: 300px;
      background: ${accentColor};
      padding: 40px 30px;
      color: #333;
    }
    .main-content {
      flex: 1;
      padding: 40px;
    }
    .profile-section {
      text-align: center;
      margin-bottom: 30px;
      padding-bottom: 30px;
      border-bottom: 2px solid ${primaryColor};
    }
    .name {
      font-size: 28px;
      font-weight: bold;
      color: ${primaryColor};
      margin-bottom: 8px;
    }
    .headline {
      font-size: 16px;
      color: #555;
      margin-bottom: 20px;
      font-weight: 300;
    }
    .contact-info {
      font-size: 14px;
      color: #666;
      display: flex;
      flex-direction: column;
      gap: 5px;
    }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 16px;
      font-weight: bold;
      color: ${primaryColor};
      text-transform: uppercase;
      margin-bottom: 15px;
      padding-bottom: 8px;
      border-bottom: 2px solid ${primaryColor};
      letter-spacing: 1px;
    }
    .item {
      margin-bottom: 20px;
    }
    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 5px;
    }
    .item-title {
      font-size: 15px;
      font-weight: bold;
      color: #333;
    }
    .item-date {
      font-size: 12px;
      color: #666;
      font-style: italic;
    }
    .item-subtitle {
      font-size: 13px;
      color: ${primaryColor};
      margin-bottom: 8px;
      font-weight: 600;
    }
    .item-description {
      font-size: 13px;
      color: #555;
      line-height: 1.6;
    }
    .skills-list {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .skill-item {
      background: rgba(0,0,0,0.1);
      padding: 6px 12px;
      border-radius: 4px;
      font-size: 12px;
      font-weight: 500;
    }
    .sidebar .skill-item {
      background: white;
      color: ${primaryColor};
    }
  </style>
</head>
<body>
  <div class="resume">
    <div class="sidebar">
      <div class="profile-section">
        <div class="name">${data.basics.fullName}</div>
        <div class="headline">${data.basics.headline}</div>
      </div>
      
      <div class="section">
        <div class="section-title">Contact</div>
        <div class="contact-info">
          <span class="contact-item">📧 ${data.basics.email}</span>
          <span class="contact-item">📱 ${data.basics.phone}</span>
          <span class="contact-item">📍 ${data.basics.location}</span>
        </div>
      </div>

      ${data.skills.length > 0 ? `
      <div class="section">
        <div class="section-title">Skills</div>
        <div class="skills-list">
          ${data.skills.map(skill => `<div class="skill-item">${skill.name}</div>`).join('')}
        </div>
      </div>
      ` : ''}

      ${data.education.length > 0 ? `
      <div class="section">
        <div class="section-title">Education</div>
        ${data.education.map(edu => `
          <div class="item">
            <div class="item-title">${edu.degree}</div>
            <div class="item-subtitle">${edu.institution}</div>
            <div class="item-date">${edu.startDate} - ${edu.endDate}</div>
          </div>
        `).join('')}
      </div>
      ` : ''}
    </div>

    <div class="main-content">
      ${data.basics.summary ? `
      <div class="section">
        <div class="section-title">Professional Summary</div>
        <div class="item-description">${data.basics.summary}</div>
      </div>
      ` : ''}

      ${data.experience.length > 0 ? `
      <div class="section">
        <div class="section-title">Work Experience</div>
        ${data.experience.map(exp => `
          <div class="item">
            <div class="item-header">
              <div class="item-title">${exp.position}</div>
              <div class="item-date">${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}</div>
            </div>
            <div class="item-subtitle">${exp.company} • ${exp.location}</div>
            <div class="item-description">${exp.description}</div>
          </div>
        `).join('')}
      </div>
      ` : ''}

      ${data.certifications && data.certifications.length > 0 ? `
      <div class="section">
        <div class="section-title">Certifications</div>
        ${data.certifications.map(cert => `
          <div class="item">
            <div class="item-header">
              <div class="item-title">${cert.name}</div>
              <div class="item-date">${cert.date}</div>
            </div>
            <div class="item-subtitle">${cert.issuer}</div>
          </div>
        `).join('')}
      </div>
      ` : ''}

      ${data.projects && data.projects.length > 0 ? `
      <div class="section">
        <div class="section-title">Projects</div>
        ${data.projects.map(project => `
          <div class="item">
            <div class="item-title">${project.name}</div>
            <div class="item-description">${project.description}</div>
          </div>
        `).join('')}
      </div>
      ` : ''}
    </div>
  </div>
</body>
</html>
  `;
};

const generateModernLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
    .resume {
      padding: 50px;
    }
    .header {
      text-align: center;
      padding: 40px 0;
      background: linear-gradient(135deg, ${accentColor} 0%, ${primaryColor}20 100%);
      margin: -50px -50px 40px -50px;
      border-bottom: 4px solid ${primaryColor};
    }
    .name {
      font-size: 42px;
      font-weight: bold;
      color: ${primaryColor};
      margin-bottom: 10px;
      letter-spacing: 2px;
    }
    .headline {
      font-size: 20px;
      color: #555;
      margin-bottom: 20px;
      font-weight: 300;
    }
    .contact-info {
      font-size: 14px;
      color: #666;
      display: flex;
      justify-content: center;
      gap: 20px;
      flex-wrap: wrap;
    }
    .section {
      margin-bottom: 35px;
    }
    .section-title {
      font-size: 20px;
      font-weight: bold;
      color: ${primaryColor};
      text-transform: uppercase;
      margin-bottom: 20px;
      padding-bottom: 10px;
      border-bottom: 3px solid ${primaryColor};
      letter-spacing: 2px;
    }
    .item {
      margin-bottom: 25px;
      padding-left: 20px;
      border-left: 3px solid ${accentColor};
    }
    .item-header {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
      margin-bottom: 8px;
    }
    .item-title {
      font-size: 17px;
      font-weight: bold;
      color: #333;
    }
    .item-date {
      font-size: 13px;
      color: #666;
      background: ${accentColor};
      padding: 4px 12px;
      border-radius: 12px;
      font-weight: 500;
    }
    .item-subtitle {
      font-size: 14px;
      color: ${primaryColor};
      margin-bottom: 10px;
      font-weight: 600;
    }
    .item-description {
      font-size: 14px;
      color: #555;
      line-height: 1.7;
    }
    .skills-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(150px, 1fr));
      gap: 15px;
    }
    .skill-item {
      background: ${accentColor};
      padding: 12px;
      border-radius: 8px;
      text-align: center;
      font-weight: 600;
      color: ${primaryColor};
      border: 2px solid ${primaryColor}40;
    }
  </style>
</head>
<body>
  <div class="resume">
    <div class="header">
      <div class="name">${data.basics.fullName}</div>
      <div class="headline">${data.basics.headline}</div>
      <div class="contact-info">
        <span>📧 ${data.basics.email}</span>
        <span>📱 ${data.basics.phone}</span>
        <span>📍 ${data.basics.location}</span>
      </div>
    </div>

    ${data.basics.summary ? `
    <div class="section">
      <div class="section-title">About Me</div>
      <div class="item-description">${data.basics.summary}</div>
    </div>
    ` : ''}

    ${data.experience.length > 0 ? `
    <div class="section">
      <div class="section-title">Experience</div>
      ${data.experience.map(exp => `
        <div class="item">
          <div class="item-header">
            <div class="item-title">${exp.position}</div>
            <div class="item-date">${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}</div>
          </div>
          <div class="item-subtitle">${exp.company} • ${exp.location}</div>
          <div class="item-description">${exp.description}</div>
        </div>
      `).join('')}
    </div>
    ` : ''}

    ${data.skills.length > 0 ? `
    <div class="section">
      <div class="section-title">Skills</div>
      <div class="skills-grid">
        ${data.skills.map(skill => `<div class="skill-item">${skill.name}</div>`).join('')}
      </div>
    </div>
    ` : ''}

    ${data.education.length > 0 ? `
    <div class="section">
      <div class="section-title">Education</div>
      ${data.education.map(edu => `
        <div class="item">
          <div class="item-header">
            <div class="item-title">${edu.degree}</div>
            <div class="item-date">${edu.startDate} - ${edu.endDate}</div>
          </div>
          <div class="item-subtitle">${edu.institution} • ${edu.location}</div>
        </div>
      `).join('')}
    </div>
    ` : ''}

    ${data.certifications && data.certifications.length > 0 ? `
    <div class="section">
      <div class="section-title">Certifications</div>
      ${data.certifications.map(cert => `
        <div class="item">
          <div class="item-header">
            <div class="item-title">${cert.name}</div>
            <div class="item-date">${cert.date}</div>
          </div>
          <div class="item-subtitle">${cert.issuer}</div>
        </div>
      `).join('')}
    </div>
    ` : ''}
  </div>
</body>
</html>
  `;
};

const generateClassicLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
      font-family: ${fontFamily}, Arial, sans-serif;
      color: ${template.textColor};
      background-color: ${template.backgroundColor};
      padding: 40px;
      font-size: 12px;
      line-height: 1.6;
    }
    .header {
      background-color: ${accentColor};
      padding: 30px;
      border-radius: 8px;
      margin-bottom: 30px;
    }
    .name {
      font-size: 32px;
      font-weight: bold;
      color: ${primaryColor};
      margin-bottom: 8px;
    }
    .headline {
      font-size: 18px;
      margin-bottom: 12px;
    }
    .contact-info {
      display: flex;
      flex-wrap: wrap;
      gap: 15px;
      font-size: 11px;
    }
    .section {
      margin-bottom: 30px;
    }
    .section-title {
      font-size: 16px;
      font-weight: bold;
      color: ${primaryColor};
      border-bottom: 2px solid ${primaryColor};
      padding-bottom: 5px;
      margin-bottom: 15px;
      text-transform: uppercase;
    }
    .item {
      margin-bottom: 20px;
    }
    .item-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 5px;
    }
    .item-title {
      font-size: 14px;
      font-weight: bold;
    }
    .item-date {
      font-size: 11px;
      font-style: italic;
      color: #666;
    }
    .item-subtitle {
      color: ${primaryColor};
      font-size: 12px;
      margin-bottom: 8px;
    }
    .text {
      font-size: 11px;
      line-height: 1.6;
      white-space: pre-line;
    }
    .skills-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .skill-badge {
      border: 1px solid ${primaryColor};
      padding: 8px 15px;
      border-radius: 6px;
      display: inline-block;
    }
    .skill-name {
      font-weight: 600;
      font-size: 11px;
    }
    .skill-level {
      font-size: 9px;
      color: ${primaryColor};
    }
  </style>
</head>
<body>
  <!-- Header -->
  <div class="header">
    <div class="name">${data.basics.fullName}</div>
    <div class="headline">${data.basics.headline}</div>
    <div class="contact-info">
      <span>${data.basics.email}</span>
      <span>•</span>
      <span>${data.basics.phone}</span>
      <span>•</span>
      <span>${data.basics.location}</span>
      ${data.basics.website ? `<span>•</span><span>${data.basics.website}</span>` : ''}
    </div>
  </div>

  <!-- Summary -->
  ${
    data.basics.summary
      ? `
  <div class="section">
    <div class="section-title">Professional Summary</div>
    <div class="text">${data.basics.summary}</div>
  </div>
  `
      : ''
  }

  <!-- Experience -->
  ${
    data.experience.length > 0
      ? `
  <div class="section">
    <div class="section-title">Work Experience</div>
    ${data.experience
      .map(
        exp => `
    <div class="item">
      <div class="item-header">
        <div class="item-title">${exp.position}</div>
        <div class="item-date">${exp.startDate} - ${exp.current ? 'Present' : exp.endDate}</div>
      </div>
      <div class="item-subtitle">${exp.company} • ${exp.location}</div>
      <div class="text">${exp.description}</div>
    </div>
    `,
      )
      .join('')}
  </div>
  `
      : ''
  }

  <!-- Education -->
  ${
    data.education.length > 0
      ? `
  <div class="section">
    <div class="section-title">Education</div>
    ${data.education
      .map(
        edu => `
    <div class="item">
      <div class="item-header">
        <div class="item-title">${edu.degree} in ${edu.field}</div>
        <div class="item-date">${edu.startDate} - ${edu.current ? 'Present' : edu.endDate}</div>
      </div>
      <div class="item-subtitle">${edu.institution} • ${edu.location}</div>
      ${edu.gpa ? `<div class="text">GPA: ${edu.gpa}</div>` : ''}
      ${edu.description ? `<div class="text">${edu.description}</div>` : ''}
    </div>
    `,
      )
      .join('')}
  </div>
  `
      : ''
  }

  <!-- Skills -->
  ${
    data.skills.length > 0
      ? `
  <div class="section">
    <div class="section-title">Skills</div>
    <div class="skills-grid">
      ${data.skills
        .map(
          skill => `
      <div class="skill-badge">
        <div class="skill-name">${skill.name}</div>
        <div class="skill-level">${skill.level}</div>
      </div>
      `,
        )
        .join('')}
    </div>
  </div>
  `
      : ''
  }

  <!-- Certifications -->
  ${
    data.certifications.length > 0
      ? `
  <div class="section">
    <div class="section-title">Certifications</div>
    ${data.certifications
      .map(
        cert => `
    <div class="item">
      <div class="item-title">${cert.name}</div>
      <div class="item-subtitle">${cert.issuer} • ${cert.date}</div>
    </div>
    `,
      )
      .join('')}
  </div>
  `
      : ''
  }

  <!-- Awards -->
  ${
    (data as any).awards && (data as any).awards.length > 0
      ? `
  <div class="section">
    <div class="section-title">Awards</div>
    ${(data as any).awards
      .map(
        (award: any) => `
    <div class="item">
      <div class="item-title">${award.title}</div>
      <div class="item-subtitle">${award.awarder || ''} • ${award.date || ''}</div>
      <div class="text">${award.summary || ''}</div>
    </div>
    `,
      )
      .join('')}
  </div>
  `
      : ''
  }

  <!-- Projects -->
  ${
    data.projects.length > 0
      ? `
  <div class="section">
    <div class="section-title">Projects</div>
    ${data.projects
      .map(
        project => `
    <div class="item">
      <div class="item-header">
        <div class="item-title">${project.name}</div>
        <div class="item-date">${(project as any).date || (project as any).dateRange || ''}</div>
      </div>
      <div class="text">${project.description}</div>
        <div class="text" style="margin-top: 5px;"><strong>Keywords:</strong> ${((project as any).keywords || []).join(', ')}</div>
    </div>
    `,
      )
      .join('')}
  </div>
  `
      : ''
  }

  <!-- Volunteer -->
  ${
    (data as any).volunteer && (data as any).volunteer.length > 0
      ? `
  <div class="section">
    <div class="section-title">Volunteer Experience</div>
    ${(data as any).volunteer
      .map(
        (vol: any) => `
    <div class="item">
      <div class="item-title">${vol.organization}</div>
      <div class="item-subtitle">${vol.position || ''} • ${vol.date || ''} • ${vol.location || ''}</div>
      <div class="text">${vol.summary || ''}</div>
    </div>
    `,
      )
      .join('')}
  </div>
  `
      : ''
  }

    <!-- Interests -->
    ${
      (data as any).interests && (data as any).interests.length > 0
        ? `
    <div class="section">
      <div class="section-title">Interests</div>
      ${ (data as any).interests.map((it: any) => `
        <div class="item">
          <div class="item-title">${it.name}</div>
          <div class="text">${(it.keywords || []).join(', ')}</div>
        </div>
      `).join('') }
    </div>
    `
        : ''
    }

  <!-- Languages -->
  ${
    data.languages.length > 0
      ? `
  <div class="section">
    <div class="section-title">Languages</div>
    <div class="text">${data.languages
      .map((l: any) => {
        if (typeof l === 'string') return l;
        const desc = l.description ? ` — ${l.description}` : '';
        const lvl = l.level ? ` • L${l.level}` : '';
        return `${l.name}${desc}${lvl}`;
      })
      .join(' • ')}</div>
  </div>
  `
      : ''
  }
</body>
</html>
  `;
};

const generateRhyhornLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  // Helper to strip HTML tags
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

  // Format bullets for description
  const formatBullets = (description: string) => {
    if (!description) return '';
    const lines = stripHtml(description).split('\n').filter(line => line.trim());
    return lines.map(line => {
      const text = line.trim().replace(/^•\s*/, '');
      return `<div class="bullet-point">${text}</div>`;
    }).join('');
  };

  // Get picture URL or fallback
  const pictureUrl = data.basics.picture || '';
  const pictureHtml = pictureUrl 
    ? `<img src="${pictureUrl}" class="photo" alt="Profile" />`
    : `<div class="photo-placeholder">👤</div>`;

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
    body {
      font-family: ${fontFamily}, 'Georgia', serif;
      color: ${template.textColor};
      background: ${template.backgroundColor};
      padding: 20px;
      font-size: 11px;
      line-height: 1.5;
    }
    .resume {
      max-width: 850px;
      margin: 0 auto;
      background: white;
      padding: 30px;
    }
    .header {
      display: flex;
      gap: 20px;
      align-items: flex-start;
      margin-bottom: 15px;
    }
    .photo {
      width: 80px;
      height: 80px;
      border-radius: 4px;
      object-fit: cover;
      border: 2px solid ${primaryColor};
    }
    .photo-placeholder {
      width: 80px;
      height: 80px;
      border-radius: 4px;
      background: #f0f0f0;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 40px;
      border: 2px solid ${primaryColor};
    }
    .header-right {
      flex: 1;
    }
    .name {
      font-size: 22px;
      font-weight: bold;
      color: ${template.textColor};
      margin-bottom: 4px;
    }
    .headline {
      font-size: 12px;
      color: ${template.textColor};
      margin-bottom: 10px;
    }
    .contact-row {
      display: flex;
      flex-wrap: wrap;
      gap: 15px;
      font-size: 10px;
      margin-bottom: 5px;
    }
    .contact-item {
      color: ${template.textColor};
    }
    .contact-item a {
      color: ${primaryColor};
      text-decoration: underline;
    }
    .profiles-section {
      margin-bottom: 10px;
    }
    .profiles-label {
      font-size: 10px;
      font-weight: bold;
      margin-bottom: 5px;
    }
    .profiles-row {
      display: flex;
      gap: 20px;
      flex-wrap: wrap;
    }
    .profile-item {
      font-size: 10px;
    }
    .profile-network {
      color: ${template.textColor};
    }
    .divider {
      height: 2px;
      background: ${primaryColor};
      margin: 12px 0;
    }
    .section {
      margin-bottom: 18px;
    }
    .section-title {
      font-size: 12px;
      font-weight: bold;
      color: ${template.textColor};
      border-bottom: 1px solid ${primaryColor};
      padding-bottom: 4px;
      margin-bottom: 10px;
    }
    .body-text {
      font-size: 10px;
      line-height: 1.6;
      color: ${template.textColor};
    }
    .experience-item {
      margin-bottom: 15px;
    }
    .exp-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 3px;
    }
    .exp-company {
      font-size: 11px;
      font-weight: bold;
      color: ${template.textColor};
    }
    .exp-date {
      font-size: 10px;
      font-style: italic;
      color: ${template.textColor};
    }
    .exp-position {
      font-size: 10px;
      font-weight: 600;
      margin-bottom: 2px;
    }
    .exp-location {
      font-size: 9px;
      color: ${template.textColor};
      margin-bottom: 5px;
    }
    .exp-website {
      font-size: 9px;
      color: ${primaryColor};
      margin-bottom: 5px;
    }
    .bullet-point {
      font-size: 10px;
      line-height: 1.5;
      color: ${template.textColor};
      padding-left: 12px;
      position: relative;
      margin-bottom: 3px;
    }
    .bullet-point:before {
      content: "•";
      position: absolute;
      left: 0;
      color: ${primaryColor};
    }
    .edu-item {
      margin-bottom: 12px;
    }
    .edu-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 3px;
    }
    .edu-school {
      font-size: 11px;
      font-weight: bold;
    }
    .edu-date {
      font-size: 10px;
      font-style: italic;
    }
    .edu-location {
      font-size: 9px;
      margin-bottom: 2px;
    }
    .edu-degree {
      font-size: 10px;
    }
    .projects-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
    }
    .project-item {
      margin-bottom: 10px;
    }
    .project-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 3px;
    }
    .project-name {
      font-size: 10px;
      font-weight: bold;
    }
    .project-role {
      font-size: 9px;
      color: ${template.textColor};
    }
    .cert-grid {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 15px;
    }
    .cert-item {
      margin-bottom: 8px;
    }
    .cert-header {
      display: flex;
      justify-content: space-between;
      margin-bottom: 2px;
    }
    .cert-name {
      font-size: 10px;
      font-weight: 600;
    }
    .cert-year {
      font-size: 9px;
    }
    .cert-issuer {
      font-size: 9px;
    }
    .skills-grid {
      display: grid;
      grid-template-columns: 1fr 1fr 1fr;
      gap: 15px;
    }
    .skill-group {
      margin-bottom: 10px;
    }
    .skill-category {
      font-size: 10px;
      font-weight: bold;
      margin-bottom: 2px;
    }
    .skill-level {
      font-size: 9px;
      font-style: italic;
      margin-bottom: 3px;
    }
    .skill-list {
      font-size: 9px;
      line-height: 1.4;
    }
    .languages-row {
      font-size: 10px;
    }
  </style>
</head>
<body>
  <div class="resume">
    <!-- HEADER -->
    <div class="header">
      ${pictureHtml}
      <div class="header-right">
        <div class="name">${data.basics.fullName}</div>
        <div class="headline">${data.basics.headline}</div>
        <div class="contact-row">
          ${data.basics.location ? `<span class="contact-item">📍 ${data.basics.location}</span>` : ''}
          ${data.basics.phone ? `<span class="contact-item">📞 ${data.basics.phone}</span>` : ''}
          ${data.basics.email ? `<span class="contact-item">📧 ${data.basics.email}</span>` : ''}
          ${data.basics.website ? `<span class="contact-item"><a href="${data.basics.website}">🔗 ${data.basics.website}</a></span>` : ''}
        </div>
      </div>
    </div>

    <!-- PROFILES -->
    ${data.basics.profiles && data.basics.profiles.length > 0 ? `
    <div class="profiles-section">
      <div class="profiles-label">Profiles</div>
      <div class="profiles-row">
        ${data.basics.profiles.map(profile => {
          const profileUrl = profile.url
            ? (typeof profile.url === 'string' ? profile.url : (profile.url as any).href || '')
            : '';

          return `
          <div class="profile-item">
            <span class="profile-icon">
              ${
                profile.network === 'LinkedIn' ? 'in' : 
                profile.network === 'GitHub' ? 'git' : 
                'link'
              }
            </span>
            ${profileUrl ? `<a href="${profileUrl}" class="contact-link" target="_blank">${profile.username}</a>` : `<span class="contact-link">${profile.username}</span>`}
          </div>
        `}).join('')}
      </div>
    </div>
    ` : ''}

    <!-- DIVIDER -->
    <div class="divider"></div>

    <!-- SUMMARY -->
    ${data.basics.summary ? `
    <div class="section">
      <div class="section-title">Summary</div>
      <div class="body-text">${stripHtml(data.basics.summary)}</div>
    </div>
    ` : ''}

    <!-- EXPERIENCE -->
    ${data.experience && data.experience.length > 0 ? `
    <div class="section">
      <div class="section-title">Experience</div>
      ${data.experience.map(exp => `
        <div class="experience-item">
          <div class="exp-header">
            <span class="exp-company">${exp.company}</span>
            <span class="exp-date">${exp.startDate} to ${exp.current ? 'Present' : exp.endDate}</span>
          </div>
          <div class="exp-position">${exp.position}</div>
          <div class="exp-location">${exp.location}</div>
          ${(exp as any).website ? `<div class="exp-website">🔗 ${(exp as any).website}</div>` : ''}
          <div class="exp-description">
            ${formatBullets(exp.description)}
          </div>
        </div>
      `).join('')}
    </div>
    ` : ''}

    <!-- EDUCATION -->
    ${data.education && data.education.length > 0 ? `
    <div class="section">
      <div class="section-title">Education</div>
      ${data.education.map(edu => `
        <div class="edu-item">
          <div class="edu-header">
            <span class="edu-school">${edu.institution}</span>
            <span class="edu-date">${edu.startDate} to ${edu.current ? 'Present' : edu.endDate}</span>
          </div>
          <div class="edu-location">${edu.location}</div>
          <div class="edu-degree">${edu.degree}${edu.field ? ' in ' + edu.field : ''}</div>
        </div>
      `).join('')}
    </div>
    ` : ''}

    <!-- PROJECTS -->
    ${data.projects && data.projects.length > 0 ? `
    <div class="section">
      <div class="section-title">Projects</div>
      <div class="projects-grid">
        ${data.projects.map(project => `
          <div class="project-item">
            <div class="project-header">
              <span class="project-name">${project.name}</span>
              <span class="project-role">${project.role || ''}</span>
            </div>
            <div class="body-text">${stripHtml(project.description)}</div>
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <!-- CERTIFICATIONS -->
    ${data.certifications && data.certifications.length > 0 ? `
    <div class="section">
      <div class="section-title">Certifications</div>
      <div class="cert-grid">
        ${data.certifications.map(cert => `
          <div class="cert-item">
            <div class="cert-header">
              <span class="cert-name">${cert.name}</span>
              <span class="cert-year">${(cert as any).year || cert.date || ''}</span>
            </div>
            <div class="cert-issuer">${cert.issuer}</div>
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}
  </div>
</body>
</html>
  `;
};

const generateNosepassLayout = (
  data: ResumeData,
  template: ResumeTemplate,
  primaryColor: string,
  fontFamily: string,
  accentColor: string,
  baseStyles: string,
): string => {
  const getPictureUrl = (picture: any): string => {
    if (!picture) return '';
    if (typeof picture === 'string') return picture;
    if (typeof picture === 'object' && picture.url) return picture.url;
    return '';
  };
  const pictureUrl = getPictureUrl(data.basics.picture);

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <style>
    ${baseStyles}
    body {
      color: #000;
      font-size: 14px;
    }
    .nosepass-container {
      max-width: 850px;
      margin: 0 auto;
      background: white;
      padding: 40px 50px;
    }
    
    .header-row {
      display: flex;
      margin-bottom: 20px;
      position: relative;
    }
    .col-left {
      width: 160px;
      flex-shrink: 0;
      padding-right: 20px;
      font-size: 13px;
      color: ${primaryColor};
      text-align: right;
      font-weight: 500;
      padding-top: 5px; /* align with text */
    }
    .col-right {
      flex: 1;
    }
    .profile-photo {
      width: 100px;
      height: 100px;
      object-fit: cover;
      border-radius: 8px;
    }

    .name {
      font-size: 28px;
      font-weight: 700;
      line-height: 1.2;
      margin-bottom: 5px;
      color: #000;
    }
    .headline {
      font-size: 16px;
      color: #333;
      margin-bottom: 10px;
      font-weight: 500;
    }
    .contact-info {
      font-size: 13px;
      line-height: 1.6;
      color: #444;
    }
    .contact-link {
      color: #444;
      text-decoration: none;
    }
    
    .main-section {
      display: flex;
      padding: 20px 0;
      border-top: 1px solid #E5E7EB;
      position: relative;
    }
    .main-section:first-of-type {
      border-top: none;
    }
    /* Section title in left column */
    .section-title {
      width: 160px;
      flex-shrink: 0;
      padding-right: 20px;
      color: ${primaryColor};
      font-size: 14px;
      text-align: right;
      font-weight: 500;
    }
    .section-content {
      flex: 1;
    }
    /* Blue marker on the right of the separator line */
    .section-marker-right {
      position: absolute;
      right: 0;
      top: -5px; /* Half of 10px height */
      width: 10px;
      height: 10px;
      background-color: ${primaryColor};
      display: block;
    }
    
    .profiles-grid {
      display: flex;
      flex-wrap: wrap;
      gap: 20px;
    }
    .profile-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
    }
    .profile-icon {
      font-weight: bold;
      color: ${primaryColor};
    }

    /* Entry styles */
    .entry-row {
      display: flex;
      margin-bottom: 20px;
    }
    .entry-row:last-child {
      margin-bottom: 0;
    }
    .entry-left { /* Date Column */
      width: 130px;
      flex-shrink: 0;
      padding-right: 15px;
      color: ${primaryColor};
      font-size: 13px;
      font-weight: 500;
    }
    .entry-right {
      flex: 1;
    }
    .entry-title {
      font-weight: 700;
      font-size: 15px;
      margin-bottom: 2px;
    }
    .entry-subtitle {
      font-size: 14px;
      color: #444;
      font-weight: 500;
      margin-bottom: 4px;
    }
    .entry-description p, .entry-description ul, .entry-description li {
      margin: 0;
      padding: 0;
      font-size: 13px;
      color: #333;
    }
    .entry-description li {
      margin-bottom: 4px;
    }
  </style>
</head>
<body>
  <div class="nosepass-container">
    
    <!-- Row 1: Header/Personal Info -->
    <div class="header-row">
      <div class="col-left">
        Personal Information
      </div>
      <div class="col-right" style="display: flex; gap: 25px;">
        ${pictureUrl ? `<img src="${pictureUrl}" class="profile-photo" />` : ''}
        <div>
          <div class="name">${data.basics.fullName}</div>
          <div class="headline">${data.basics.headline}</div>
          <div class="contact-info">
             ${data.basics.location ? `<div>${data.basics.location}</div>` : ''}
             ${data.basics.phone ? `<div>${data.basics.phone}</div>` : ''}
             ${data.basics.email ? `<div><a href="mailto:${data.basics.email}" class="contact-link">${data.basics.email}</a></div>` : ''}
             ${data.basics.website ? `<div><a href="${data.basics.website}" class="contact-link">${data.basics.website}</a></div>` : ''}
          </div>
        </div>
      </div>
    </div>

    <!-- Profiles -->
    ${data.basics.profiles && data.basics.profiles.length > 0 ? `
    <div class="main-section">
      <div class="section-title">Profiles</div>
      <div class="section-marker-right"></div>
      <div class="section-content">
        <div class="profiles-grid">
          ${data.basics.profiles.map(profile => `
            <div class="profile-item">
              <span class="profile-icon">
                ${profile.network}
              </span>
              <a href="${profile.url || '#'}" class="contact-link" target="_blank">${profile.username}</a>
            </div>
          `).join('')}
        </div>
      </div>
    </div>
    ` : ''}

    <!-- Summary -->
    ${data.basics.summary ? `
    <div class="main-section">
      <div class="section-title">Summary</div>
      <div class="section-marker-right"></div>
      <div class="section-content" style="font-size: 13px;">
        ${data.basics.summary}
      </div>
    </div>
    ` : ''}

    <!-- Experience -->
    ${data.experience && data.experience.length > 0 ? `
    <div class="main-section">
      <div class="section-title">Experience</div>
      <div class="section-marker-right"></div>
      <div class="section-content">
        ${data.experience.map(item => `
          <div class="entry-row">
            <div class="entry-left">${item.dateRange || item.startDate}</div>
            <div class="entry-right">
              <div class="entry-title">${item.company}</div>
              <div class="entry-subtitle">${item.position}</div>
              <div class="entry-description">${item.description}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}

    <!-- Education -->
    ${data.education && data.education.length > 0 ? `
    <div class="main-section">
      <div class="section-title">Education</div>
      <div class="section-marker-right"></div>
      <div class="section-content">
        ${data.education.map(item => `
          <div class="entry-row">
            <div class="entry-left">${item.dateRange || item.startDate}</div>
            <div class="entry-right">
              <div class="entry-title">${item.institution}</div>
              <div class="entry-subtitle">${item.degree} ${item.field ? `in ${item.field}` : ''}</div>
            </div>
          </div>
        `).join('')}
      </div>
    </div>
    ` : ''}
    
    <!-- Skills -->
    ${data.skills && data.skills.length > 0 ? `
    <div class="main-section">
      <div class="section-title">Skills</div>
      <div class="section-marker-right"></div>
      <div class="section-content">
          ${data.skills.map(skill => `
            <div class="entries-row" style="margin-bottom: 10px;">
               <div style="font-weight: 600; font-size: 14px;">${skill.name}</div>
               <div style="font-size: 13px; color: #444;">${skill.keywords ? skill.keywords.join(', ') : ''}</div>
            </div>
          `).join('')}
      </div>
    </div>
    ` : ''}
    
    <!-- Certifications -->
    ${data.certifications && data.certifications.length > 0 ? `
    <div class="main-section">
      <div class="section-title">Certifications</div>
      <div class="section-marker-right"></div>
      <div class="section-content">
         ${data.certifications.map(cert => `
           <div class="entry-row">
             <div class="entry-left">${cert.date || cert.year}</div>
             <div class="entry-right">
               <div class="entry-title">${cert.name}</div>
               <div class="entry-subtitle">${cert.issuer}</div>
             </div>
           </div>
         `).join('')}
      </div>
    </div>
    ` : ''}

  </div>
</body>
</html>
  `;
};

export const generateResumePDF = async (
  data: ResumeData,
  template: ResumeTemplate,
  customColor?: string,
  customFont?: string,
): Promise<{success: boolean; filePath?: string; error?: string}> => {
  try {
    // Generate HTML content
    const htmlContent = generateHTMLContent(data, template, customColor, customFont);

    // Configure PDF options
    const safeName = (data.basics.fullName || 'Resume')
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '_');
    const fileName = `${safeName || 'Resume'}_Resume`;
    const options = {
      html: htmlContent,
      fileName: fileName,
      directory: Platform.OS === 'ios' ? 'Documents' : 'Documents',
      base64: false,
    };

    // Generate PDF
    const file = await generatePDF(options);

    // Check if file was generated successfully
    if (!file || !file.filePath) {
      throw new Error('Failed to generate PDF file');
    }

    // For Android, save directly to Downloads folder and open for preview
    if (Platform.OS === 'android') {
      const sourcePath = file.filePath.replace(/^file:\/\//, '');

      try {
        const exists = await ReactNativeBlobUtil.fs.exists(sourcePath);
        if (!exists) {
          throw new Error('Generated PDF file does not exist');
        }

        const pdfFileName = `${fileName}.pdf`;
        const mediaStorePath =
          await ReactNativeBlobUtil.MediaCollection.copyToMediaStore(
            {
              name: pdfFileName,
              parentFolder: '',
              mimeType: 'application/pdf',
            },
            'Download',
            sourcePath,
          );
        await ReactNativeBlobUtil.fs.scanFile([
          {path: mediaStorePath, mime: 'application/pdf'},
        ]);

        return {
          success: true,
          filePath: mediaStorePath,
        };
      } catch (androidError: any) {
        
        const downloadsPath = `${ReactNativeBlobUtil.fs.dirs.DownloadDir}/${fileName}.pdf`;
        const downloadsExists = await ReactNativeBlobUtil.fs.exists(downloadsPath);
        if (downloadsExists) {
          await ReactNativeBlobUtil.fs.unlink(downloadsPath);
        }

        const base64 = await ReactNativeBlobUtil.fs.readFile(sourcePath, 'base64');
        await ReactNativeBlobUtil.fs.writeFile(downloadsPath, base64, 'base64');
        await ReactNativeBlobUtil.fs.scanFile([
          {path: downloadsPath, mime: 'application/pdf'},
        ]);

        return {
          success: true,
          filePath: downloadsPath,
        };
        /*
        const shareFilePath = file.filePath;
        // Ensure exactly one file:// prefix — avoids double-prefix crash
        const shareUrl = toFileUri(shareFilePath);
        
        await Share.open({
          url: shareUrl,
          type: 'application/pdf',
          title: 'Save Resume PDF',
          subject: `${data.basics.fullName || 'Resume'} - Resume`,
          failOnCancel: false,
        });

        return {
          success: true,
          filePath: shareFilePath,
        };
        */
      }
    }

    // For iOS, use Share sheet as before
    try {
      const shareUrl = file.filePath;
      
      await Share.open({
        url: shareUrl,
        type: 'application/pdf',
        title: 'Save Resume PDF',
        subject: `${data.basics.fullName} - Resume`,
        failOnCancel: false,
      });

      return {
        success: true,
        filePath: file.filePath,
      };
    } catch (shareError: any) {
      
      // If user just cancelled, don't show error
      if (shareError.message && (
        shareError.message.includes('User did not share') || 
        shareError.message.includes('User cancelled')
      )) {
        return {
          success: true,
          filePath: file.filePath,
        };
      }
      
      return {
        success: true,
        filePath: file.filePath,
      };
    }
  } catch (error) {
    
    return {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate PDF',
    };
  }
};
