export { getLatestWork } from "./application/get-latest-work";
export { findInconsistencies } from "./domain/consistency";
export type { Certificate } from "./domain/certificate";
export type { Course } from "./domain/course";
export { projectHref, type Project } from "./domain/project";
export type { TechnologyArea } from "./domain/technology";
export { githubRepositoryGateway } from "./infrastructure/github-repository-gateway";
export { sessionActivityCache } from "./infrastructure/session-activity-cache";
export { caseStudySection, type CaseStudy } from "./presentation/case-study";
export { commerceSection, type CommerceContent } from "./presentation/commerce-section";
export { doorsSection, type DoorsContent } from "./presentation/doors-section";
export { educationSection, type EducationContent } from "./presentation/education-section";
export { profileFacts, showLatestWork, type ProfileContent } from "./presentation/profile";
export {
  mountProjects,
  projectsSection,
  type ProjectsContent,
} from "./presentation/projects-section";
export { mountSkills, skillsSection, type SkillsContent } from "./presentation/skills-section";
