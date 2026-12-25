export { getLatestWork } from "./application/get-latest-work";
export { findInconsistencies } from "./domain/consistency";
export type { Course } from "./domain/course";
export type { Project } from "./domain/project";
export type { TechnologyArea } from "./domain/technology";
export { githubRepositoryGateway } from "./infrastructure/github-repository-gateway";
export { sessionActivityCache } from "./infrastructure/session-activity-cache";
export { caseStudySection, type CaseStudy } from "./presentation/case-study";
export { commerceSection, type CommerceContent } from "./presentation/commerce-section";
export { educationSection, type EducationContent } from "./presentation/education-section";
export { processSection, type ProcessContent } from "./presentation/process-section";
export { profileFacts, showLatestWork, type ProfileContent } from "./presentation/profile";
export {
  mountProjects,
  projectsSection,
  type ProjectsContent,
} from "./presentation/projects-section";
export {
  mountTechnologies,
  technologiesSection,
  type TechnologiesContent,
} from "./presentation/technologies-section";
