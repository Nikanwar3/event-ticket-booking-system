# Backend Test Report

Generated: 2026-12-10, via `npm test -- --coverage` in `backend/`.

```

> event-ticket-booking-backend@1.0.0 pretest
> node scripts/setup-test-db.js

Syncing test database schema at file:./tests/test.db...
Environment variables loaded from .env
Prisma schema loaded from prisma/schema.prisma
Datasource "db": SQLite database "test.db" at "file:./tests/test.db"

The database is already in sync with the Prisma schema.


> event-ticket-booking-backend@1.0.0 test
> cross-env NODE_ENV=test jest --runInBand --coverage

-------------------------|---------|----------|---------|---------|--------------------
File                     | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s  
-------------------------|---------|----------|---------|---------|--------------------
All files                |    94.3 |    85.29 |   95.91 |   94.72 |                    
 src                     |   94.44 |      100 |      50 |   94.44 |                    
  app.ts                 |   94.44 |      100 |      50 |   94.44 | 15                 
 src/controllers         |   94.28 |      100 |     100 |   93.22 |                    
  auth.controller.ts     |     100 |      100 |     100 |     100 |                    
  bookings.controller.ts |   96.15 |      100 |     100 |   95.45 | 28                 
  events.controller.ts   |   90.32 |      100 |     100 |   88.46 | 18,27,45           
 src/db                  |     100 |      100 |     100 |     100 |                    
  client.ts              |     100 |      100 |     100 |     100 |                    
 src/middleware          |      92 |      100 |     100 |    90.9 |                    
  auth.ts                |     100 |      100 |     100 |     100 |                    
  errorHandler.ts        |   71.42 |      100 |     100 |   66.66 | 11-12              
 src/routes              |     100 |      100 |     100 |     100 |                    
  auth.routes.ts         |     100 |      100 |     100 |     100 |                    
  bookings.routes.ts     |     100 |      100 |     100 |     100 |                    
  events.routes.ts       |     100 |      100 |     100 |     100 |                    
 src/services            |   92.48 |     87.5 |   94.44 |   94.03 |                    
  auth.service.ts        |   95.23 |    86.66 |     100 |      95 | 42,62              
  bookings.service.ts    |     100 |      100 |     100 |     100 |                    
  events.service.ts      |   88.88 |    85.48 |   91.66 |   91.46 | 68,157-161,185,197 
 src/utils               |   94.44 |       25 |     100 |   94.11 |                    
  constants.ts           |     100 |      100 |     100 |     100 |                    
  errors.ts              |     100 |      100 |     100 |     100 |                    
  jwt.ts                 |   85.71 |       25 |     100 |   83.33 | 11,20              
 tests/helpers           |     100 |       80 |     100 |     100 |                    
  auth.ts                |     100 |      100 |     100 |     100 |                    
  db.ts                  |     100 |      100 |     100 |     100 |                    
  factories.ts           |     100 |    66.66 |     100 |     100 | 9                  
-------------------------|---------|----------|---------|---------|--------------------
```
