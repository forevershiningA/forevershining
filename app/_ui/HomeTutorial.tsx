import VideoGuides from './VideoGuides';
import guides from '#/app/_internal/video-guides.json';

export default function HomeTutorial() {
  return (
    <section
      id="how-it-works"
      aria-labelledby="tutorial-heading"
      className="day:bg-[#f8f6f0] day:text-[#1d1a17] scroll-mt-24 bg-[#12100e] py-10 text-white lg:py-12"
    >
      <div
        id="video-tutorials"
        className="mx-auto max-w-7xl scroll-mt-24 px-4 sm:px-6 lg:px-8"
      >
        <VideoGuides
          home
          guides={guides
            .filter((g) => g.featured)
            .slice(0, 8)
            .map(({ transcript: _transcript, ...guide }) => guide)}
        />
      </div>
    </section>
  );
}
