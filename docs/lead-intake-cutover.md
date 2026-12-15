# Lead intake cutover

The seven project forms share a private Netlify Forms inbox, with a source field on each. Free SEO audits and the two resource downloads have their own inboxes. Set up authenticated team review and email alerts; the site does not subscribe submitters to marketing or automate outbound messages.

## Before merging

1. In the Netlify project bound to workwithcolby.com, confirm Forms detection is enabled and confirm submission allowance and any overage policy. Check that the draft preview deploy detected project-inquiry, seo-audit-request, seo-dashboard-kit and seo-prompt-kit. Raw source having data-netlify=true is not proof a deploy detected anything.
2. Configure owner-approved internal submission notifications for all four forms, without adding outside recipients. Do not send sample emails to prospective customers.
3. Submit one marked QA inquiry and one test per dedicated form using an address controlled by the owner, after coordinating with whoever handles notifications. On each check the success screen, an exact single stored row, contact fields, entry/source attribution, and the internal notification. Verify links to the two resources. Check mobile and keyboard use; verify the SEO audit dialog.
4. Publish together once verified. Quickly repeat on the custom domain, then remove or label the QA submissions so they are not contacted or included in business metrics.

## Old submissions and rollback

Preserve HighLevel data. With authorized access, review form submissions first, then contacts and opportunities for the same date range; export private copies and match by submission ID or time and contact details. Do not assume the absence of an opportunity means the contact was lost. No backend can recover fills that never reached it. Keep the old functions through cache expiry; don't put old records into a public repo.

If the new route fails on production, temporarily use a clearly displayed text-to-Colby fallback or redeploy the last known working release. Before turning on any CRM feed, test authenticated import, deduplication and retries against a synthetic lead. Never make successful CRM delivery a prerequisite for storing the source submission.
