import type { ElephantPreferences, SampleRequest } from "@/types/brief";

export const DEFAULT_ELEPHANT_PREFERENCES: ElephantPreferences = {
  roleStyle: "product-studio",
  strictness: "strict",
  briefTone: "client-friendly",
  customRules: [
    "Always ask who provides final copy, logos, and product images.",
    "Flag vague timeline words like 'ASAP', 'soon', or 'next week' as unclear wording.",
    "Include mobile responsiveness and basic handover documentation in deliverables when building a website.",
  ],
};

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "bakery-order",
    label: "Bakery WhatsApp Message",
    context: "Small business owner, informal & ambiguous",
    text: `Hey! We want a fresh modern website for Hearth & Crumb Bakery. People should be able to browse our daily pastries, see prices, and place pre-orders for weekend pickup without calling us. Keep the checkout super simple and fast. We'll also need a way for my sister to update Sold Out items from her phone. Can we have a clean hero section, customer reviews, and Google Maps link? Hoping to launch sometime next month before the food festival, let us know what it takes!`,
  },
  {
    id: "campus-club",
    label: "Student Hackathon Portal",
    context: "University club, missing auth & hosting decisions",
    text: `We need a website for our college Design & Tech club before our annual showcase. Students should be able to submit their projects with screenshots and a short demo link, and visitors can browse past winners and filter by track (AI, Web, Hardware). Judges will need some kind of private view to score submissions and leave feedback. Needs to look super sleek and work great on phones during the event. Let's make it easy for future club leads to maintain next year.`,
  },
  {
    id: "saas-landing",
    label: "Founder SaaS Email",
    context: "Startup founder, buzzwords & hidden scope",
    text: `Hi team, looking to build a high-converting marketing site + interactive pricing calculator for MetricPulse (our B2B analytics tool). We want 5-6 core pages, a blog powered by whatever is easiest, dark mode vibe like Linear, and an AI-powered onboarding widget on the homepage where visitors describe their team size and get a recommended plan. We already have a rough logo but no final copy yet. Need it ready for our seed announcement soon — budget is flexible if the quality is top-notch.`,
  },
];
