import { faFacebook, faGithub, faLinkedin, faSquareInstagram } from "@fortawesome/free-brands-svg-icons";
import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";

export const CONTACT_EMAIL = "giannisprokopos@gmail.com";

export interface SocialLink {
  label: string;
  icon: IconDefinition;
  hoverColor: string;
  url: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  { label: "LinkedIn", icon: faLinkedin, hoverColor: "hover:text-sky-600", url: "https://www.linkedin.com/in/john-prokopos" },
  { label: "GitHub", icon: faGithub, hoverColor: "hover:text-neutral-900", url: "https://github.com/prokoposgiannis" },
  { label: "Facebook", icon: faFacebook, hoverColor: "hover:text-blue-600", url: "https://www.facebook.com/prokoposgiannis" },
  { label: "Instagram", icon: faSquareInstagram, hoverColor: "hover:text-pink-600", url: "https://www.instagram.com/prokopos.giannis" },
];
