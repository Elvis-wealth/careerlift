export const SITE_NAME = "CareerLift";

export const SITE_DESCRIPTION = "Clear CVs and tailored cover letters for Nigerian graduates.";

export const HOME_TITLE = `${SITE_NAME} — Fix your CV and cover letters`;

export function pageTitle(title: string): string {
  return `${title} | ${SITE_NAME}`;
}
