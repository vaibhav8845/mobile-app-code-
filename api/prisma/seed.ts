import { PrismaClient, UserRole, UserStatus, VerificationStatus, OpportunityType, WorkMode, EmploymentType, OpportunityStatus } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Seeding Interviewaxis database...');

  // ─── Permissions ──────────────────────────────────────────
  const permissions = await seedPermissions();
  console.log(`✅ ${permissions.length} permissions seeded`);

  // ─── Admin User ───────────────────────────────────────────
  const adminUser = await seedAdminUser();
  console.log(`✅ Admin user seeded: ${adminUser.email}`);

  // ─── Industries ───────────────────────────────────────────
  const industries = await seedIndustries();
  console.log(`✅ ${industries.length} industries seeded`);

  // ─── Skills ───────────────────────────────────────────────
  const skills = await seedSkills();
  console.log(`✅ ${skills.length} skills seeded`);

  // ─── Demo Companies ───────────────────────────────────────
  const companies = await seedCompanies();
  console.log(`✅ ${companies.length} demo companies seeded`);

  // ─── Demo Institute ───────────────────────────────────────
  const institute = await seedInstitute();
  console.log(`✅ Demo institute seeded: ${institute.name}`);

  // ─── Demo Users ───────────────────────────────────────────
  const users = await seedDemoUsers();
  console.log(`✅ ${users.length} demo users seeded`);

  // ─── Demo Opportunities ───────────────────────────────────
  const opps = await seedOpportunities(companies, skills);
  console.log(`✅ ${opps.length} demo opportunities seeded`);

  // ─── Resume Templates ─────────────────────────────────────
  const templates = await seedResumeTemplates();
  console.log(`✅ ${templates.length} resume templates seeded`);

  console.log('\n🎉 Interviewaxis seed completed successfully!');
  console.log('\nDemo Credentials:');
  console.log('  Admin:     admin@interviewaxis.com / Admin@123!');
  console.log('  Candidate: candidate@demo.com / Demo@123!');
  console.log('  Employer:  employer@demo.com / Demo@123!');
  console.log('  TPO:       tpo@demo.com / Demo@123!');
}

async function seedAdminUser() {
  const hash = await bcrypt.hash('Admin@123!', 12);

  return prisma.user.upsert({
    where: { email: 'admin@interviewaxis.com' },
    update: {},
    create: {
      email: 'admin@interviewaxis.com',
      passwordHash: hash,
      role: UserRole.SUPER_ADMIN,
      status: UserStatus.ACTIVE,
      emailVerified: true,
      onboardingDone: true,
      referralCode: 'ADMIN001',
    },
  });
}

async function seedDemoUsers() {
  const hash = await bcrypt.hash('Demo@123!', 12);

  const users = await Promise.all([
    // Candidate
    prisma.user.upsert({
      where: { email: 'candidate@demo.com' },
      update: {},
      create: {
        email: 'candidate@demo.com',
        passwordHash: hash,
        role: UserRole.CANDIDATE,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        referralCode: 'CAND001',
        candidateProfile: {
          create: {
            firstName: 'Rohan',
            lastName: 'Verma',
            headline: 'Full-Stack Developer | B.Tech CS | IIT Bombay 2026',
            bio: 'Passionate about building scalable web applications. Experienced in React, Node.js, and cloud technologies.',
            currentLocation: 'Bombay, Maharashtra',
            linkedinUrl: 'https://linkedin.com/in/rohanverma',
            githubUrl: 'https://github.com/rohanverma',
            careerScore: 72,
            isOpenToWork: true,
            isPublic: true,
            slug: 'rohan-verma',
            preferredJobTypes: [OpportunityType.INTERNSHIP, OpportunityType.FRESHER_JOB],
            preferredWorkModes: [WorkMode.HYBRID, WorkMode.REMOTE],
          },
        },
      },
    }),

    // Employer
    prisma.user.upsert({
      where: { email: 'employer@demo.com' },
      update: {},
      create: {
        email: 'employer@demo.com',
        passwordHash: hash,
        role: UserRole.EMPLOYER,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        referralCode: 'EMP001',
      },
    }),

    // TPO
    prisma.user.upsert({
      where: { email: 'tpo@demo.com' },
      update: {},
      create: {
        email: 'tpo@demo.com',
        passwordHash: hash,
        role: UserRole.TPO,
        status: UserStatus.ACTIVE,
        emailVerified: true,
        onboardingDone: true,
        referralCode: 'TPO001',
      },
    }),
  ]);

  return users;
}

async function seedIndustries() {
  const industryData = [
    { name: 'Information Technology', slug: 'information-technology' },
    { name: 'Software & SaaS', slug: 'software-saas' },
    { name: 'E-Commerce & Retail', slug: 'ecommerce-retail' },
    { name: 'Banking & Finance', slug: 'banking-finance' },
    { name: 'FinTech', slug: 'fintech' },
    { name: 'EdTech', slug: 'edtech' },
    { name: 'HealthTech', slug: 'healthtech' },
    { name: 'Consulting & Strategy', slug: 'consulting-strategy' },
    { name: 'Manufacturing & Engineering', slug: 'manufacturing-engineering' },
    { name: 'Media & Entertainment', slug: 'media-entertainment' },
    { name: 'Logistics & Supply Chain', slug: 'logistics-supply-chain' },
    { name: 'Real Estate & Construction', slug: 'real-estate-construction' },
    { name: 'Automotive', slug: 'automotive' },
    { name: 'Telecommunications', slug: 'telecommunications' },
    { name: 'FMCG & Consumer Goods', slug: 'fmcg-consumer-goods' },
  ];

  return Promise.all(
    industryData.map((ind) =>
      prisma.industry.upsert({
        where: { slug: ind.slug },
        update: {},
        create: ind,
      }),
    ),
  );
}

async function seedSkills() {
  const skillData = [
    // Programming Languages
    { name: 'JavaScript', category: 'Programming' },
    { name: 'TypeScript', category: 'Programming' },
    { name: 'Python', category: 'Programming' },
    { name: 'Java', category: 'Programming' },
    { name: 'Go', category: 'Programming' },
    { name: 'Rust', category: 'Programming' },
    { name: 'C++', category: 'Programming' },
    { name: 'Swift', category: 'Programming' },
    // Frontend
    { name: 'React.js', category: 'Frontend' },
    { name: 'Next.js', category: 'Frontend' },
    { name: 'Vue.js', category: 'Frontend' },
    { name: 'Angular', category: 'Frontend' },
    { name: 'Tailwind CSS', category: 'Frontend' },
    { name: 'HTML/CSS', category: 'Frontend' },
    // Backend
    { name: 'Node.js', category: 'Backend' },
    { name: 'NestJS', category: 'Backend' },
    { name: 'Express.js', category: 'Backend' },
    { name: 'Django', category: 'Backend' },
    { name: 'FastAPI', category: 'Backend' },
    { name: 'Spring Boot', category: 'Backend' },
    // Database
    { name: 'PostgreSQL', category: 'Database' },
    { name: 'MySQL', category: 'Database' },
    { name: 'MongoDB', category: 'Database' },
    { name: 'Redis', category: 'Database' },
    { name: 'Elasticsearch', category: 'Database' },
    // Cloud & DevOps
    { name: 'AWS', category: 'Cloud & DevOps' },
    { name: 'Docker', category: 'Cloud & DevOps' },
    { name: 'Kubernetes', category: 'Cloud & DevOps' },
    { name: 'CI/CD', category: 'Cloud & DevOps' },
    { name: 'Terraform', category: 'Cloud & DevOps' },
    // Data & AI
    { name: 'Machine Learning', category: 'Data & AI' },
    { name: 'Deep Learning', category: 'Data & AI' },
    { name: 'TensorFlow', category: 'Data & AI' },
    { name: 'PyTorch', category: 'Data & AI' },
    { name: 'Data Analysis', category: 'Data & AI' },
    { name: 'SQL', category: 'Data & AI' },
    { name: 'Power BI', category: 'Data & AI' },
    // Design
    { name: 'Figma', category: 'Design' },
    { name: 'UI/UX Design', category: 'Design' },
    { name: 'User Research', category: 'Design' },
    { name: 'Prototyping', category: 'Design' },
    // Management
    { name: 'Product Management', category: 'Management' },
    { name: 'Project Management', category: 'Management' },
    { name: 'Agile/Scrum', category: 'Management' },
    // Finance
    { name: 'Financial Modeling', category: 'Finance' },
    { name: 'Excel / Advanced Excel', category: 'Finance' },
    { name: 'Valuation', category: 'Finance' },
    { name: 'Investment Banking', category: 'Finance' },
  ];

  return Promise.all(
    skillData.map((skill) =>
      prisma.skill.upsert({
        where: { slug: skill.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-') },
        update: {},
        create: {
          name: skill.name,
          slug: skill.name.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-'),
          category: skill.category,
          isVerified: true,
        },
      }),
    ),
  );
}

async function seedCompanies() {
  const companyData = [
    {
      name: 'Google India',
      slug: 'google-india',
      description: 'Google is a global technology leader focused on improving the ways people connect with information.',
      companySize: '10000+',
      foundedYear: 1998,
      headquarters: 'Bangalore, Karnataka',
      websiteUrl: 'https://careers.google.com',
      verificationStatus: VerificationStatus.VERIFIED,
      isFeatured: true,
      rating: 4.8,
    },
    {
      name: 'Microsoft India',
      slug: 'microsoft-india',
      description: 'Microsoft enables digital transformation for the era of an intelligent cloud and an intelligent edge.',
      companySize: '10000+',
      foundedYear: 1975,
      headquarters: 'Hyderabad, Telangana',
      websiteUrl: 'https://careers.microsoft.com',
      verificationStatus: VerificationStatus.VERIFIED,
      isFeatured: true,
      rating: 4.7,
    },
    {
      name: 'Flipkart',
      slug: 'flipkart',
      description: "India's leading e-commerce marketplace, offering quality products across 150+ categories.",
      companySize: '10000+',
      foundedYear: 2007,
      headquarters: 'Bangalore, Karnataka',
      websiteUrl: 'https://flipkart.com',
      verificationStatus: VerificationStatus.VERIFIED,
      isFeatured: true,
      rating: 4.5,
    },
    {
      name: 'Razorpay',
      slug: 'razorpay',
      description: 'Razorpay is India\'s leading full-stack financial solutions company.',
      companySize: '2000+',
      foundedYear: 2014,
      headquarters: 'Bangalore, Karnataka',
      websiteUrl: 'https://razorpay.com',
      verificationStatus: VerificationStatus.VERIFIED,
      isFeatured: false,
      rating: 4.6,
    },
  ];

  return Promise.all(
    companyData.map((company) =>
      prisma.company.upsert({
        where: { slug: company.slug },
        update: {},
        create: company,
      }),
    ),
  );
}

async function seedInstitute() {
  return prisma.institute.upsert({
    where: { slug: 'iit-bombay' },
    update: {},
    create: {
      name: 'Indian Institute of Technology Bombay',
      slug: 'iit-bombay',
      shortName: 'IIT Bombay',
      instituteType: 'Central University',
      naacGrade: 'A++',
      nirfRanking: 3,
      establishedYear: 1958,
      city: 'Mumbai',
      state: 'Maharashtra',
      country: 'India',
      contactEmail: 'placements@iitb.ac.in',
      totalStudents: 12000,
      placementRate: 95.5,
      avgPackage: 2500000,
      highestPackage: 12000000,
      verificationStatus: VerificationStatus.VERIFIED,
      isFeatured: true,
    },
  });
}

async function seedOpportunities(companies: any[], skills: any[]) {
  const reactSkill = skills.find((s) => s.name === 'React.js');
  const nodeSkill = skills.find((s) => s.name === 'Node.js');
  const pythonSkill = skills.find((s) => s.name === 'Python');
  const mlSkill = skills.find((s) => s.name === 'Machine Learning');
  const figmaSkill = skills.find((s) => s.name === 'Figma');
  const sqlSkill = skills.find((s) => s.name === 'SQL');

  const google = companies.find((c) => c.slug === 'google-india');
  const microsoft = companies.find((c) => c.slug === 'microsoft-india');
  const flipkart = companies.find((c) => c.slug === 'flipkart');
  const razorpay = companies.find((c) => c.slug === 'razorpay');

  if (!google || !microsoft) return [];

  const adminUser = await prisma.user.findFirst({ where: { role: UserRole.SUPER_ADMIN } });

  const opportunities = [
    {
      companyId: google.id,
      postedById: adminUser!.id,
      title: 'Software Engineering Intern — Summer 2026',
      slug: 'swe-intern-google-2026',
      type: OpportunityType.INTERNSHIP,
      employmentType: EmploymentType.INTERNSHIP,
      workMode: WorkMode.HYBRID,
      description: 'Join Google as a Software Engineering Intern and work on products used by billions. You will work on real projects alongside world-class engineers, contributing to features shipped to global users.',
      responsibilities: '- Design and implement software solutions\n- Write clean, maintainable code\n- Collaborate with cross-functional teams\n- Participate in code reviews',
      requirements: '- Pursuing B.Tech/B.E in CS or related field (3rd/4th year)\n- Strong DSA fundamentals\n- Proficiency in at least one programming language\n- Experience with React or similar frameworks is a plus',
      locations: [{ city: 'Bangalore', state: 'Karnataka', country: 'India' }],
      salaryMin: 80000,
      salaryMax: 100000,
      salaryCurrency: 'INR',
      salaryPeriod: 'month',
      duration: '3-6 months',
      openings: 25,
      applicationDeadline: new Date('2026-06-30'),
      startDate: new Date('2026-07-01'),
      experienceMin: 0,
      experienceMax: 1,
      educationRequired: ['B.Tech', 'B.E', 'M.Tech'],
      status: OpportunityStatus.ACTIVE,
      isFeatured: true,
      publishedAt: new Date(),
      viewCount: 8420,
      applicationCount: 2841,
    },
    {
      companyId: microsoft.id,
      postedById: adminUser!.id,
      title: 'Data Science Intern',
      slug: 'data-science-intern-microsoft-2026',
      type: OpportunityType.INTERNSHIP,
      employmentType: EmploymentType.INTERNSHIP,
      workMode: WorkMode.REMOTE,
      description: 'Microsoft is looking for talented Data Science interns to join our AI & Research team. You will work on cutting-edge ML projects that power Microsoft products.',
      locations: [{ city: 'Hyderabad', state: 'Telangana', country: 'India' }, { city: 'Remote', state: '', country: 'India' }],
      salaryMin: 75000,
      salaryMax: 95000,
      salaryCurrency: 'INR',
      salaryPeriod: 'month',
      duration: '3 months',
      openings: 15,
      applicationDeadline: new Date('2026-06-15'),
      startDate: new Date('2026-07-15'),
      experienceMin: 0,
      experienceMax: 1,
      status: OpportunityStatus.ACTIVE,
      isFeatured: true,
      publishedAt: new Date(),
      viewCount: 5621,
      applicationCount: 1847,
    },
  ];

  const created = await Promise.all(
    opportunities.map((opp) =>
      prisma.opportunity.upsert({
        where: { slug: opp.slug },
        update: {},
        create: {
          ...opp,
          locations: opp.locations,
        },
      }),
    ),
  );

  // Add skills to opportunities
  if (reactSkill && created[0]) {
    await prisma.opportunitySkill.upsert({
      where: { opportunityId_skillId: { opportunityId: created[0].id, skillId: reactSkill.id } },
      update: {},
      create: { opportunityId: created[0].id, skillId: reactSkill.id, isRequired: true },
    });
  }
  if (mlSkill && created[1]) {
    await prisma.opportunitySkill.upsert({
      where: { opportunityId_skillId: { opportunityId: created[1].id, skillId: mlSkill.id } },
      update: {},
      create: { opportunityId: created[1].id, skillId: mlSkill.id, isRequired: true },
    });
  }

  return created;
}

async function seedResumeTemplates() {
  const templates = [
    { name: 'Executive Pro', slug: 'executive-pro', category: 'Professional', isPremium: false },
    { name: 'Modern Clean', slug: 'modern-clean', category: 'Modern', isPremium: false },
    { name: 'Tech Focused', slug: 'tech-focused', category: 'Technical', isPremium: false },
    { name: 'Creative Edge', slug: 'creative-edge', category: 'Creative', isPremium: true },
    { name: 'Academic Gold', slug: 'academic-gold', category: 'Academic', isPremium: false },
    { name: 'Minimal Impact', slug: 'minimal-impact', category: 'Minimal', isPremium: false },
  ];

  return Promise.all(
    templates.map((t) =>
      prisma.resumeTemplate.upsert({
        where: { slug: t.slug },
        update: {},
        create: {
          ...t,
          config: {
            colors: { primary: '#0D1B2A', accent: '#C41E3A' },
            fonts: { heading: 'Inter', body: 'Inter' },
            sections: ['summary', 'experience', 'education', 'skills', 'projects', 'certifications'],
          },
        },
      }),
    ),
  );
}

async function seedPermissions() {
  const permData = [
    { name: 'opportunities:create', module: 'opportunities', action: 'create', description: 'Create job postings' },
    { name: 'opportunities:read', module: 'opportunities', action: 'read', description: 'View opportunities' },
    { name: 'opportunities:update', module: 'opportunities', action: 'update', description: 'Edit postings' },
    { name: 'opportunities:delete', module: 'opportunities', action: 'delete', description: 'Delete postings' },
    { name: 'opportunities:approve', module: 'opportunities', action: 'approve', description: 'Approve pending postings' },
    { name: 'users:read', module: 'users', action: 'read', description: 'View user profiles' },
    { name: 'users:update', module: 'users', action: 'update', description: 'Update user profiles' },
    { name: 'users:delete', module: 'users', action: 'delete', description: 'Delete users' },
    { name: 'users:suspend', module: 'users', action: 'suspend', description: 'Suspend users' },
    { name: 'companies:verify', module: 'companies', action: 'verify', description: 'Verify companies' },
    { name: 'institutes:verify', module: 'institutes', action: 'verify', description: 'Verify institutes' },
    { name: 'admin:access', module: 'admin', action: 'access', description: 'Access admin panel' },
    { name: 'analytics:view', module: 'analytics', action: 'view', description: 'View analytics' },
  ];

  return Promise.all(
    permData.map((p) =>
      prisma.permission.upsert({
        where: { name: p.name },
        update: {},
        create: p,
      }),
    ),
  );
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
