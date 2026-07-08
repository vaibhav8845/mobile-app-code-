export interface ModifyResumeTemplate {
  id: string;
  name: string;
  description: string;
  thumbnail: any;
  primaryColor: string;
  backgroundColor: string;
}

type ModifyResumeTemplateConfig = {
  id: string;
  name: string;
  description: string;
  thumbnail: any;
  primaryColor: string;
};

const createModifyTemplate = ({
  id,
  name,
  description,
  thumbnail,
  primaryColor,
}: ModifyResumeTemplateConfig): ModifyResumeTemplate => ({
  id,
  name,
  description,
  thumbnail,
  primaryColor,
  backgroundColor: '#ffffff',
});

const additionalModifyTemplates: ModifyResumeTemplate[] = [
  createModifyTemplate({
    id: 'temp4',
    name: 'Template 4',
    description: '',
    thumbnail: require('../assets/temp4.png'),
    primaryColor: '#0F766E',
  }),
  createModifyTemplate({
    id: 'temp5',
    name: 'Template 5',
    description: '',
    thumbnail: require('../assets/temp5.png'),
    primaryColor: '#1D4ED8',
  }),
  createModifyTemplate({
    id: 'temp6',
    name: 'Template 6',
    description: '',
    thumbnail: require('../assets/temp6.png'),
    primaryColor: '#C2410C',
  }),
  createModifyTemplate({
    id: 'temp7',
    name: 'Template 7',
    description: '',
    thumbnail: require('../assets/temp7.png'),
    primaryColor: '#475569',
  }),
  createModifyTemplate({
    id: 'temp8',
    name: 'Template 8',
    description: '',
    thumbnail: require('../assets/temp8.png'),
    primaryColor: '#7C2D12',
  }),
  createModifyTemplate({
    id: 'temp9',
    name: 'Template 9',
    description: '',
    thumbnail: require('../assets/temp9.png'),
    primaryColor: '#166534',
  }),
  createModifyTemplate({
    id: 'temp10',
    name: 'Template 10',
    description: '',
    thumbnail: require('../assets/temp10.png'),
    primaryColor: '#7E22CE',
  }),
  createModifyTemplate({
    id: 'temp11',
    name: 'Template 11',
    description: '',
    thumbnail: require('../assets/temp11.png'),
    primaryColor: '#0F172A',
  }),
  createModifyTemplate({
    id: 'temp12',
    name: 'Template 12',
    description: '',
    thumbnail: require('../assets/temp12.png'),
    primaryColor: '#BE123C',
  }),
  createModifyTemplate({
    id: 'temp13',
    name: 'Template 13',
    description: '',
    thumbnail: require('../assets/temp13.png'),
    primaryColor: '#0369A1',
  }),
  createModifyTemplate({
    id: 'temp14',
    name: 'Template 14',
    description: '',
    thumbnail: require('../assets/temp14.png'),
    primaryColor: '#9A3412',
  }),
  createModifyTemplate({
    id: 'temp15',
    name: 'Template 15',
    description: '',
    thumbnail: require('../assets/temp15.png'),
    primaryColor: '#334155',
  }),
  createModifyTemplate({
    id: 'temp16',
    name: 'Template 16',
    description: '',
    thumbnail: require('../assets/temp16.png'),
    primaryColor: '#15803D',
  }),
  createModifyTemplate({
    id: 'temp17',
    name: 'Template 17',
    description: '',
    thumbnail: require('../assets/temp17.png'),
    primaryColor: '#1E40AF',
  }),
  createModifyTemplate({
    id: 'temp18',
    name: 'Template 18',
    description: '',
    thumbnail: require('../assets/temp18.png'),
    primaryColor: '#A21CAF',
  }),
  createModifyTemplate({
    id: 'temp19',
    name: 'Template 19',
    description: '',
    thumbnail: require('../assets/temp19.png'),
    primaryColor: '#B45309',
  }),
  createModifyTemplate({
    id: 'temp20',
    name: 'Template 20',
    description: '',
    thumbnail: require('../assets/temp20.png'),
    primaryColor: '#BE185D',
  }),
  createModifyTemplate({
    id: 'temp21',
    name: 'Template 21',
    description: '',
    thumbnail: require('../assets/temp21.png'),
    primaryColor: '#047857',
  }),
  createModifyTemplate({
    id: 'temp22',
    name: 'Template 22',
    description: '',
    thumbnail: require('../assets/temp22.png'),
    primaryColor: '#1D4ED8',
  }),
  createModifyTemplate({
    id: 'temp23',
    name: 'Template 23',
    description: '',
    thumbnail: require('../assets/temp23.png'),
    primaryColor: '#7C3AED',
  }),
  createModifyTemplate({
    id: 'temp24',
    name: 'Template 24',
    description: '',
    thumbnail: require('../assets/temp24.png'),
    primaryColor: '#C2410C',
  }),
  createModifyTemplate({
    id: 'temp25',
    name: 'Template 25',
    description: '',
    thumbnail: require('../assets/temp25.png'),
    primaryColor: '#0F766E',
  }),
  createModifyTemplate({
    id: 'temp26',
    name: 'Template 26',
    description: '',
    thumbnail: require('../assets/temp26.png'),
    primaryColor: '#B91C1C',
  }),
  createModifyTemplate({
    id: 'temp27',
    name: 'Template 27',
    description: '',
    thumbnail: require('../assets/temp27.png'),
    primaryColor: '#475569',
  }),
  createModifyTemplate({
    id: 'temp28',
    name: 'Template 28',
    description: '',
    thumbnail: require('../assets/temp28.png'),
    primaryColor: '#0F766E',
  }),
  createModifyTemplate({
    id: 'temp29',
    name: 'Template 29',
    description: '',
    thumbnail: require('../assets/temp29.png'),
    primaryColor: '#4338CA',
  }),
  createModifyTemplate({
    id: 'temp30',
    name: 'Template 30',
    description: '',
    thumbnail: require('../assets/temp30.png'),
    primaryColor: '#0369A1',
  }),
  createModifyTemplate({
    id: 'temp31',
    name: 'Template 31',
    description: '',
    thumbnail: require('../assets/temp31.png'),
    primaryColor: '#A16207',
  }),
  createModifyTemplate({
    id: 'temp32',
    name: 'Template 32',
    description: '',
    thumbnail: require('../assets/temp32.png'),
    primaryColor: '#166534',
  }),
  createModifyTemplate({
    id: 'temp33',
    name: 'Template 33',
    description: 'Recommended',
    thumbnail: require('../assets/temp33.png'),
    primaryColor: '#9F1239',
  }),
];

export const MODIFY_RESUME_TEMPLATES: ModifyResumeTemplate[] = [
  {
    id: 'thiago-braga',
    name: 'Template 1',
    description: '',
    thumbnail: require('../assets/temp1.png'),
    primaryColor: '#3498db',
    backgroundColor: '#ffffff',
  },
  {
    id: 'stephen-colbert',
    name: 'Template 2',
    description: '',
    thumbnail: require('../assets/temp2.png'),
    primaryColor: '#00b4d8',
    backgroundColor: '#ffffff',
  },
  {
    id: 'jonathan-doe',
    name: 'Template 3',
    description: 'Recommended',
    thumbnail: require('../assets/temp3.png'),
    primaryColor: '#2c3e50',
    backgroundColor: '#ffffff',
  },
  ...additionalModifyTemplates,
];

export const UNIQUE_MODIFY_RESUME_TEMPLATES: ModifyResumeTemplate[] =
  MODIFY_RESUME_TEMPLATES.filter(template =>
    [
      'thiago-braga',
      'stephen-colbert',
      'jonathan-doe',
      'temp7',
      'temp8',
      'temp9',
      'temp12',
    ].includes(template.id),
  );

export const getModifyTemplateById = (id: string): ModifyResumeTemplate | undefined => {
  return MODIFY_RESUME_TEMPLATES.find(template => template.id === id);
};
