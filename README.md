# StreamBox: Movie and Series Streaming Website

Web Technologies semester project, PUCIT, University of the Punjab.

## Team
| Name | Roll number | Work |
|---|---|---|
| Asma Ashfaq (Team Lead) | BITF24M011 | Content, player, recommendations |
| Mahnoor Habib | BITF24M003 | Login, SSO, profile, billing |
| Hira Islam | BITF24M035 | Dashboard, admin, design, database |

## Features
- **Content:** movies, series and seasons, search, genre rows, details page, My List, Continue watching
- **Users:** signup, login, Google sign-in (SSO), profile, password change, admin can block users
- **Player:** seek bar, volume, resume, auto-play next episode
- **Billing:** prepaid balance check, postpaid invoices, late fee, access denial when overdue
- **Dashboard:** active users, subscriptions (green paid, yellow pending, red overdue), collected vs remaining, overdue payments, charts, most watched
- **Admin content:** upload and delete movies, series and episodes
- **Recommendations:** rule-based, using the genres a user watches (not a trained AI model)

## Tools
HTML, CSS, JavaScript, Node.js, Express, MySQL, Chart.js

## Folders
| Folder | Contents |
|---|---|
| `public/` | Pages, styles, scripts, posters |
| `routes/` | Server logic (API) |
| `database/` | Connection, `setup.sql`, `demo.js` |
| `videos/` | MP4 files (not uploaded to GitHub) |

## Setup
1. Install Node.js (LTS) and MySQL with Workbench.
2. Run `database/setup.sql` in Workbench (new installation only).
3. Copy `.env.example` to `.env` and set your MySQL password and a long `SESSION_SECRET`. `GOOGLE_CLIENT_ID` is needed only for Google sign-in.
4. Create a `videos` folder containing `bunny.mp4` and `sintel.mp4` (links in `CREDITS.md`).
5. Run `npm install`, then `npm start`, and open http://localhost:3000

`setup.sql` adds sample titles only. Other films can be added from the **Add content** page.

## Admin account
Sign up, run this in Workbench, then log in again:

    UPDATE streaming.users SET role = 'admin' WHERE email = 'you@example.com';

## Sample data
`node database/demo.js YourPassword123` creates sample users (`ali@demo.local`, `bilal@demo.local` and others) with paid, pending and overdue bills.

## Assumptions and limits
- A plan period is 30 days, postpaid bills are due in 7 days, and the late fee is Rs 100.
- Payments are simulated. Bill emails are only printed in the terminal.
- There is no live connection to the Banking or Email Service projects.