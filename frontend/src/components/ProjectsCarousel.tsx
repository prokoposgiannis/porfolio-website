// Interactive island: steps through the projects on the home page.
import { useState } from "react";
import { config } from "@fortawesome/fontawesome-svg-core";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChevronLeft,
  faChevronRight,
} from "@fortawesome/free-solid-svg-icons";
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
  // Hovering the back tab lights up the whole back sheet, not only the tab.
  const [backHovered, setBackHovered] = useState(false);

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
      setBackHovered(false);
    });
  };

  const arrowClass = (disabled: boolean) =>
    `user-select-none text-xl ${
      disabled
        ? "text-gray-400"
        : "transform transition-transform duration-50 hover:scale-150 text-black cursor-pointer"
    }`;

  return (
    <>
      <div
        role="tablist"
        aria-label="Projects"
        className="relative z-10 -mb-px flex items-end justify-between user-select-none"
      >
        {TABS.map(({ status, label }) => {
          const selected = status === tab;
          return (
            <button
              key={status}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => selectTab(status)}
              onMouseEnter={() => !selected && setBackHovered(true)}
              onMouseLeave={() => setBackHovered(false)}
              className={`folder-tab font-hand px-8 pb-1 text-3xl leading-none transition-colors duration-100 ${
                selected
                  ? "folder-tab-selected pt-3 text-gray-900"
                  : `folder-tab-idle mb-2 pt-2 ${backHovered ? "folder-tab-hovered text-gray-900" : "text-gray-600"}`
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      <div className="relative flex flex-grow min-h-0">
        <div className="absolute left-0 z-10 flex h-full items-center justify-center">
          <button
            type="button"
            aria-label="Previous project"
            disabled={isFirst}
            onClick={() => go(-1)}
          >
            <FontAwesomeIcon
              icon={faChevronLeft}
              className={arrowClass(isFirst)}
            />
          </button>
        </div>

        {/* The back sheet of the folder: peeks out above the panel and carries the other tab. */}
        <div
          aria-hidden="true"
          className={`absolute inset-x-0 -top-2 h-16 rounded-2xl transition-colors duration-100 ${
            backHovered ? "bg-folder-hover" : "bg-folder-back"
          } ${tab === "active" ? "rounded-tr-none" : "rounded-tl-none"}`}
        />

        <div
          role="tabpanel"
          className={`folder-sheet relative h-full bg-folder-front rounded-2xl font-hand text-3xl leading-tight w-full ${tab === "active" ? "rounded-tl-none" : "rounded-tr-none"}`}
        >
          <div
            className={`transition-opacity flex h-full duration-100 ${transitioning ? "opacity-0" : "opacity-100"}`}
          >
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
                    <span className="m-auto text-gray-400 user-select-none">
                      image coming soon :)
                    </span>
                  )}
                </div>
                <div className="relative min-h-0 overflow-x-hidden overflow-y-auto flex flex-col px-3 pb-8 w-1/2">
                  <h1 className="text-5xl mb-2">{project.title}</h1>
                  <p className="text-[2.375rem] leading-tight">
                    {project.summary}
                  </p>
                </div>
                <div className="justify-center items-center absolute bottom-1 right-6 flex flex-col user-select-none hover:underline text-gray-800 text-3xl transform transition-transform duration-50 hover:scale-110">
                  <a href={`/projects/${project.nextUrl}`}>details</a>
                </div>
              </div>
            ) : (
              <div className="flex flex-grow justify-center p-6 items-center">
                No projects yet.
              </div>
            )}
          </div>
        </div>

        <div className="absolute right-0 z-10 flex h-full items-center justify-center">
          <button
            type="button"
            aria-label="Next project"
            disabled={isLast}
            onClick={() => go(1)}
          >
            <FontAwesomeIcon
              icon={faChevronRight}
              className={arrowClass(isLast)}
            />
          </button>
        </div>
      </div>
    </>
  );
}
