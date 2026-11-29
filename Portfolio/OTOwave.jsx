import { ArrowLeft, Github } from "lucide-react";
import { Link } from "react-router-dom";
import { ThemeToggle } from "../components/ThemeToggle";

const techStack = [
  "React Native 0.88",
  "TypeScript",
  "react-native-track-player",
  "Zustand",
  "react-native-mmkv",
  "Reanimated & Gesture Handler",
];

const roadmap = [
  {
    phase: "Phase 1",
    title: "Setup & Background Service",
    status: "In progress",
    description:
      "Playback service with remote and lock-screen controls is wired up, and a temporary test screen is used to verify play, pause, stop and seek on Android.",
  },
  {
    phase: "Phase 2",
    title: "UI & Navigation",
    status: "Planned",
    description:
      "MiniPlayer, progress bar and playback controls, plus Home, Library and Full Player screens with tab navigation.",
  },
  {
    phase: "Phase 3",
    title: "Category-Specific Features",
    status: "Planned",
    description:
      "Music mode with previous, next, repeat and shuffle. Podcast and audiobook mode with 15s and 30s jumps, playback speed and a chapter drawer.",
  },
  {
    phase: "Phase 4",
    title: "Persist & Resume",
    status: "Planned",
    description:
      "Save playback position every few seconds to MMKV and resume from it on the next launch, plus a sleep timer.",
  },
  {
    phase: "Phase 5",
    title: "Offline Downloads",
    status: "Later",
    description:
      "Download audio for offline listening and switch between remote and local playback automatically.",
  },
];

const technicalHighlights = [
  "Audio runs in a headless background service, separate from the React UI, so playback is not tied to screen lifecycle.",
  "Lock-screen, notification and Bluetooth controls are routed through the same service via remote event listeners.",
  "Playback is configured with auto-handled interruptions, so phone calls and other audio sources are managed by the player.",
  "Planned state split: Zustand for queue, library and preferences, with MMKV for fast resume-position persistence.",
];

const ScreenshotPlaceholder = () => (
  <div
    role="img"
    aria-label="OTOwave screenshot placeholder"
    className="flex aspect-[9/16] w-full max-w-[280px] items-center justify-center rounded-xl border-2 border-dashed border-primary/40 bg-card p-6 text-center"
  >
    <div>
      <p className="font-semibold">Screenshot Placeholder</p>
      <p className="mt-2 text-xs text-muted-foreground">
        App screenshots will be added as the UI is built.
      </p>
    </div>
  </div>
);

export const OTOwaveProject = () => {
  return (
    <div className="min-h-screen bg-background px-4 py-12 text-foreground">
      <ThemeToggle />
      <div className="container mx-auto max-w-4xl space-y-12 text-left">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-primary transition-opacity hover:opacity-80"
        >
          <ArrowLeft size={18} />
          Back to Portfolio
        </Link>

        <section className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-sm font-semibold uppercase tracking-wide text-primary">
              Personal Project
            </p>
            <span className="rounded-full border border-primary/40 bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
              Ongoing
            </span>
          </div>
          <h1 className="text-4xl font-bold leading-tight md:text-5xl">
            OTOwave
          </h1>
          <p className="text-xl text-muted-foreground">
            A cross-platform audio player for music, podcasts and audiobooks,
            with background playback and resume support.
          </p>
          <p className="text-primary">
            React Native, TypeScript, Background Audio, Zustand, MMKV
          </p>

          <div className="flex flex-wrap gap-4 pt-2">
            <a
              href="https://github.com/AditFadhillah/OTOwave"
              target="_blank"
              rel="noopener noreferrer"
              className="cosmic-button inline-flex items-center gap-2"
            >
              <Github size={18} />
              Source Code
            </a>
          </div>
        </section>

        <div className="flex justify-center">
          <ScreenshotPlaceholder />
        </div>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Overview</h2>
          <p className="leading-relaxed text-muted-foreground">
            OTOwave is a mobile audio player built to run on iOS and Android.
            The goal is continuous background playback, lock-screen controls,
            and playback positions that persist between sessions. The audio
            engine is kept separate from the UI, so playback keeps working
            while the app is in the background. The project is still in
            active development and currently focused on the core playback
            foundation.
          </p>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Technical Highlights</h2>
          <ul className="list-disc space-y-2 pl-5 text-muted-foreground">
            {technicalHighlights.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </section>

        <section className="space-y-6">
          <h2 className="text-2xl font-bold">Roadmap</h2>
          <ol className="space-y-4">
            {roadmap.map((item) => (
              <li
                key={item.phase}
                className="space-y-2 rounded-xl border border-border bg-card p-4"
              >
                <div className="flex flex-wrap items-center gap-3">
                  <span className="text-sm font-semibold uppercase tracking-wide text-primary">
                    {item.phase}
                  </span>
                  <span className="rounded-full border border-border px-3 py-0.5 text-xs font-medium text-muted-foreground">
                    {item.status}
                  </span>
                </div>
                <h3 className="text-xl font-semibold">{item.title}</h3>
                <p className="text-muted-foreground">{item.description}</p>
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-4">
          <h2 className="text-2xl font-bold">Tech Stack</h2>
          <div className="flex flex-wrap gap-2">
            {techStack.map((tech) => (
              <span
                key={tech}
                className="rounded-full border border-border bg-card px-3 py-1 text-sm text-muted-foreground"
              >
                {tech}
              </span>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-xl border border-primary/30 bg-primary/5 p-6">
          <h2 className="text-2xl font-bold">Project Status</h2>
          <p className="leading-relaxed text-muted-foreground">
            OTOwave is still in progress. The background playback service and
            remote controls are in place and being tested on Android. Next up
            are the player UI, library navigation and resume support.
          </p>
        </section>
      </div>
    </div>
  );
};
