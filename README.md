# Eagle Flight reverse proxy

Handles customer sign-in and routes passenger and administrator requests to the search and booking services.

Use Node.js 24 and MySQL 8. Run `npm ci`, copy `.env.example` to `.env`, and enter the credentials for this service’s own MySQL database. Set `SERVICE_KEY` to the same random secret of at least 32 characters in all three backends. Generate a separate random `JWT_SECRET` of at least 32 characters. Set `flightService` and `bookingService` to the corresponding service URLs.

Run `npx sequelize-cli db:create` if the database still needs to be created, then run `npm run db:migrate`. Start the service with `npm start`. Use `npm run dev` for automatic restarts or `npm test` for the local regression checks. The frontend connects to this gateway on port 3001 by default.

Customers can sign up through the frontend. Use `npm run grant:admin -- user@example.com` to grant administrator access to an existing account. For local demo accounts, set `ENABLE_SAMPLE_SIGN_INS=true` and restart the gateway.
