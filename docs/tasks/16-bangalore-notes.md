# Task 16 · Bangalore pilot

Mumbai and Bangalore are both pilot cities. The home headline and eyebrow, footer, and directory metadata use the shared city list. The public directory and job board group areas by city, and the directory still offers “any area”. The “All Bangalore / Travel OK” option can find creators who list Bangalore as a service city.

Signup offers an optional area on the city step and clears the area when the city changes. The selected area carries into the creator profile. Studio uses the profile’s city to offer areas and keeps older saved labels available. The brief uses the creator’s city and falls back to the creator’s location when a client’s saved area belongs to the other pilot city.

The Bangalore Studio listing is marked as demo and uses the existing demo data switch.

## Checks

- TypeScript, lint, and the demo production build ran in an isolated workspace copy that contains no environment files. The build used cached fonts and a workspace tracing root.
- The six existing Node test scripts passed. The upload script skipped its HEIC case because the installed Sharp binary cannot encode the fixture. The two SQL tests require a disposable migrated Supabase database, which was unavailable.
- Chrome verified both directory groups, filtering and clearing for both cities, signup area persistence and reset, and the selected Bangalore area in Studio. It also verified that the brief keeps saved client notes while resetting a Mumbai area for a Bangalore creator.

## Screenshots

Chrome DevTools used a 390 px viewport with mobile emulation enabled.

- [Home headline](../../tmp-email-preview/shots-16/home-headline-390.png)
- [Directory area picker](../../tmp-email-preview/shots-16/directory-area-picker-390.png)
- [Signup city choice](../../tmp-email-preview/shots-16/signup-city-choice-390.png)
