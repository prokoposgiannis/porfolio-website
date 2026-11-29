// Interactive island: steps through the projects on the home page.
import { useState } from "react";
import { config } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faChevronLeft, faChevronRight } from "@fortawesome/free-solid-svg-icons";
import type { Project, ProjectStatus } from "@/lib/api";

config.autoAddCss = false; // Font Awesome CSS is imported once in BaseLayout

interface Props {
  projects: Project[];
}

const FADE_MS = 100;

const TABS: { status: ProjectStatus; label: string }[] = [
  { status: "active", label: "active" },
  { status: "discontinued", label: "discontinued" },
];

export default function ProjectsCarousel({ projects: allProjects }: Props) {
  const [tab, setTab] = useState<ProjectStatus>("active");
  const [current, setCurrent] = useState(0);
  const [transitioning, setTransitioning] = useState(false);

  const projects = allProjects.filter((p) => p.status === tab);

  const isFirst = current === 0;
  const isLast = current === projects.length - 1;
  const project = projects[current];

  // Fade out, change what is shown, fade back in.
  const fade = (change: () => void) => {
    setTransitioning(true);
    setTimeout(() => {
      change();
      setTransitioning(false);
    }, FADE_MS);
  };

  const go = (step: -1 | 1) => {
    if ((step === -1 && isFirst) || (step === 1 && isLast)) return;
    fade(() => setCurrent((i) => i + step));
  };

  const selectTab = (status: ProjectStatus) => {
    if (status === tab) return;
    fade(() => {
      setTab(status);
      setCurrent(0);
    });
  };

  const arrowClass = (disabled: boolean) =>
    `user-select-none text-xl ${
      disabled ? "text-gray-400" : "transform transition-transform duration-50 hover:scale-150 text-black cursor-pointer"
    }`;

  return (
    <>
      <div role="tablist" aria-label="Projects" className="flex justify-between px-6 user-select-none">
        {TABS.map(({ status, label }) => {
          const selected = status === tab;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => selectTab(status)}
              className={`rounded-t-xl px-5 pt-2 pb-1 text-md transition-colors duration-100 ${
                selected ? "bg-gray-100 font-bold text-gray-900" : "text-gray-500 hover:text-gray-900"
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="relative flex flex-grow">
        <div className="absolute left-0 z-10 flex h-full items-center justify-center">
          <button type="button" aria-label="Previous project" disabled={isFirst} onClick={() => go(-1)}>
            <FontAwesomeIcon icon={faChevronLeft} className={arrowClass(isFirst)} />
          </button>
        </div>

        <div role="tabpanel" className="h-full shadow-lg bg-gray-100 rounded-2xl w-full">
          <div className={`transition-opacity flex h-full duration-100 ${transitioning ? "opacity-0" : "opacity-100"}`}>
            {project ? (
              <div className="relative flex flex-row w-full h-full p-6">
                <div className="relative flex px-3 bg-gray-900 flex-col rounded-lg w-1/2">
                  {project.imageUrls[0] ? (
                    <img
                      src={project.imageUrls[0]}
                      alt={`Screenshot of ${project.title}`}
                      className="absolute inset-0 w-full h-full object-contain p-4"
                    />
                  ) : (
                    <span className="m-auto text-gray-400 user-select-none">image coming soon</span>
                  )}
                </div>
                <div className="relative overflow-x-hidden flex flex-col px-3 w-1/2">
                  <h1 className="text-xl font-bold">{project.title}</h1>
                  <p className="text-justify">{project.summary}</p>
                </div>
                <div className="justify-center items-center absolute bottom-1 right-6 flex flex-col user-select-none hover:underline text-gray-800 text-md transform transition-transform duration-50 hover:scale-110">
                  <a href={`/projects/${project.nextUrl}`}>details</a>
                </div>
              </div>
            ) : (
              <div className="flex flex-grow justify-center p-6 items-center">No projects yet.</div>
            )}
          </div>
        </div>

        <div className="absolute right-0 z-10 flex h-full items-center justify-center">
          <button type="button" aria-label="Next project" disabled={isLast} onClick={() => go(1)}>
            <FontAwesomeIcon icon={faChevronRight} className={arrowClass(isLast)} />
          </button>
        </div>
      </div>
    </>
  );
}
