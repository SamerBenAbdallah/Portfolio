import type { PortfolioProject, ProjectVideo } from "../../lib/projects/types";
import { MediaBrowser } from "../../lib/projects/MediaBrowser";

export function ProjectMedia({ project }: { project: PortfolioProject }) {
  const videos: ProjectVideo[] = project.video_items.length
    ? project.video_items
    : project.video_url
      ? [{ title: project.title, src: project.video_url, poster: project.cover_image, duration: "VIDEO" }]
      : [];
  return <MediaBrowser title={project.title} kind={project.project_type} images={project.gallery_images} videos={videos} cover={project.cover_image} longform={project.longform} standalone />;
}
