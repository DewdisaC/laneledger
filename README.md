# LaneLedger

Student expense tracker. Log spending in Sri Lankan rupees, compare categories for the month, and save a new entry through a small Node.js API.

This is a portfolio demo. Entries stay in the browser (`localStorage`). When the page is opened from the Node server, each new entry is also posted to `POST /api/expenses`.

## What you can do

- See this month’s total and a bar for each category
- Add a note, category, and amount
- Filter the list by Food, Transport, Study, Rent, or Other
- Confirm the API is connected from the status line

## Run it

```bash
npm start
```

Open [http://localhost:4174](http://localhost:4174).

`GET /api/health` and `GET /api/expenses` read the in-memory list. The server keeps entries only until it stops.

Opening `index.html` directly still logs expenses in the browser. The API status then stays offline.

## Stack

HTML, CSS, and JavaScript in the browser. Node.js `http` server with no dependencies.
