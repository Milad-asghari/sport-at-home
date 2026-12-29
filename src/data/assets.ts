import heroStudioImg from '../assets/images/hero_home_studio_1798558180611.jpg';
import strengthMinimalImg from '../assets/images/idea_strength_minimal_1798558177578.jpg';
import mobilityFlowImg from '../assets/images/idea_mobility_flow_1798558177776.jpg';
import conditioningRopeImg from '../assets/images/idea_conditioning_rope_1798558181913.jpg';
import tipsCornerImg from '../assets/images/tips_home_corner_1798558181438.jpg';

export const EDITORIAL_IMAGES = {
  hero: heroStudioImg,
  strength: strengthMinimalImg,
  mobility: mobilityFlowImg,
  conditioning: conditioningRopeImg,
  corner: tipsCornerImg,
} as const;

export type EditorialImageKey = keyof typeof EDITORIAL_IMAGES;
