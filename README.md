# Event Ticket Booking System

A ticket booking app where users register, browse and search upcoming events, book tickets and cancel bookings, and admins manage events and seats through the API. Backend: Django REST Framework with SimpleJWT auth and SQLite. Frontend: React (Vite) with Tailwind CSS.

## Screenshots

### Login
![Login](screenshots/Login.png)

### Event list
![Event list](screenshots/Event-booking.png)

### Search
![Search](screenshots/Search-Engine.png)

### My bookings with cancel
![My bookings](screenshots/MyBookings.png)

## Setup

### Backend

Developed with Python 3.13 (Python 3.12 or newer is needed for the Django version used).

```
python -m venv venv
venv\Scripts\activate
pip install -r backend/requirements.txt
cd backend
python manage.py migrate
python manage.py createsuperuser
python manage.py runserver
```

On macOS or Linux, activate with `source venv/bin/activate`. The API runs at http://localhost:8000/api.

Optional sample data (5 upcoming events plus one past event):

```
python manage.py shell -c "exec(open('seed_events.py').read())"
```

### Frontend

Developed with Node.js 20 or newer.

```
cd frontend
npm install
copy .env.example .env
npm run dev
```

On macOS or Linux, use `cp .env.example .env`. The app runs at http://localhost:5173. The API address is set by `VITE_API_URL` in `frontend/.env`.

## Tests

```
cd backend
python manage.py test
```

Result: 58 tests, all passing. The full output is in [test-output.txt](test-output.txt).

Coverage of the `tickets` app (excluding tests and migrations):

```
coverage run manage.py test
coverage report --include="tickets/*" --omit="tickets/tests.py,tickets/migrations/*"
```

Total coverage: 100% (155 statements, 0 missed).

## API

All paths start with `/api`. Protected endpoints need the header `Authorization: Bearer <access token>`.

| Method | Path | Access | Purpose |
| --- | --- | --- | --- |
| POST | /auth/register | public | Create a user |
| POST | /auth/login | public | Get a JWT token |
| POST | /events | admin | Create an event |
| GET | /events | public | List upcoming events only |
| GET | /events/search | public | Search events |
| PUT | /events/:id | admin | Update an event |
| DELETE | /events/:id | admin | Delete an event |
| POST | /events/:id/book | logged in | Book tickets, body `{ "tickets": 2 }` |
| POST | /events/:id/add-seats | admin | Add seats, body `{ "seats": 50 }` |
| GET | /bookings/me | logged in | Your bookings |
| POST | /bookings/:id/cancel | owner | Cancel a booking |

Search query parameters: `name`, `venue`, `category`, `date_from`, `date_to` (dates as `YYYY-MM-DD`), `min_price`, `max_price`. All are optional and can be combined. Name and venue match partial text, ignoring case. Search covers all events, including past ones, so a date range can find them; booking a started event is still rejected.

## Design decisions

- The total price is copied onto the booking when it is made, so a later price change does not alter old bookings.
- Booking, add-seats and cancel run inside a transaction with `select_for_update()` on the event row. SQLite has no row locks and serialises writes instead, so this becomes a real row lock on PostgreSQL. The tests cover the sequential last-seat case, not truly parallel requests.
- Money is stored as decimals and returned as strings, never floats.
- Event codes are unique, enforced by the serializer (clear 400 error) and by the database.
- The JWT access token lasts 12 hours so a demo session does not expire.
- Event posters are matched to events by event code in the frontend. The backend does not store images.

## What is not built

- Admin screens in the frontend. The admin endpoints (create, update, delete events and add seats) work through the API and are covered by tests. Use the Django admin at /admin or an API client.
- Deployment.

## Image credits

The event posters in `frontend/public/posters/` are used for demonstration only.

[YOUR TURN: list where each image came from, for example "Rock Night poster: generated with ...", "trumpet photo: iStock ...", "curtain stage: ...", "tech illustration: ...", "Derby street photo: ..."]

## My AI Usage

I used Claude (Anthropic) throughout this assessment.

- **Planning:** Claude helped me turn the assessment PDF into a build order and a list of test cases for each rule.
- **Backend:** Claude wrote the tests and the code for each feature in red-green cycles. I committed the failing test first, then the code. One commit (duplicate username, missing password, unknown booking id) holds tests that passed immediately, because DRF and Django already provide that behaviour. I committed them as protection and said so in the commit message.
- **Frontend:** Claude wrote the React screens (login and register, event list with booking, search, my bookings with cancel).
- **Design:** the visual direction (gradient hero, category chips, themed cards) came from a design idea I made in a separate Claude session, and Claude built it in React and Tailwind in this one.
- **What I did:** I set up the project, ran every command, tested each screen in the browser, and debugged problems along the way (for example a class pasted into the wrong file, a missing import after a partial edit, and a mis-named seed script). I chose the images, took the screenshots, and decided what to cut because of the deadline.
- **Commits:** every commit where Claude helped has a `Co-authored-by: Claude <noreply@anthropic.com>` trailer.
- **Prompts:** all my sessions are saved unedited in the `prompts` folder.

