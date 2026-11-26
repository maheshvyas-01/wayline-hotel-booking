# Wayline — Hotel Booking Portal

Spring Boot + Angular + MySQL hotel booking app. Search by location and dates, see live availability and the exact total, book a room, receive a unique reference, then look the booking up and cancel it with reference + email.

**Surprise feature — Clear Terms:** the cancellation timeline and exact refund amounts are shown *before* you pay, again on the voucher, and once more before you confirm a cancellation.
**Bonus feature — Smart Dates:** when a hotel is sold out for your dates, the app offers the nearest same-length stays (±3 days) that still have a room.

Time spent: ~__ hours (fill in before submitting). Unfinished items: none of the required scope; see "Limitations" in DESIGN.md.

## Folder structure
```
wayline/
├── README.md  DESIGN.md  .gitignore
├── backend/                         Spring Boot 3.3 (Java 17, Maven)
│   ├── pom.xml
│   └── src/
│       ├── main/java/com/wayline/stay/
│       │   ├── WaylineApplication.java
│       │   ├── config/      ClockConfig            (single IST clock)
│       │   ├── common/      ApiException
│       │   ├── domain/      Hotel, RoomInventory, Booking, BookingStatus
│       │   ├── repository/  Hotel/RoomInventory/Booking repositories
│       │   ├── service/     PricingService, DateRules, RefundPolicy,
│       │   │                AvailabilityService, HotelService, BookingService
│       │   ├── dto/         Dtos (requests, responses, ApiError)
│       │   └── web/         HotelController, BookingController, GlobalExceptionHandler
│       ├── main/resources/  application.properties, schema.sql, data.sql
│       └── test/java/...    Pricing, DateRules, RefundPolicy, BookingService tests
└── frontend/                        Angular 18 (standalone components, signals)
    ├── proxy.conf.json              forwards /api to localhost:8080
    └── src/app/
        ├── pages/   home, stays, stay-detail, confirmation, manage
        └── shared/  api.service, booking-store, models, utils,
                     date-range (custom calendar), policy, voucher
```

## Prerequisites
- JDK 17+ (`java -version`)
- Maven 3.9+ (`mvn -v`)
- MySQL 8.x running locally (Community Server + Workbench)
- Node 18.19+ or 20+ (`node -v`)

## 1. Database
Nothing to create by hand: on first start the backend creates the `wayline` database (if your user may), then runs `schema.sql` and `data.sql` (both safe to re-run; 6 sample hotels). To run them manually, open both files from `backend/src/main/resources/` in MySQL Workbench against a database named `wayline`.

Credentials are **never** stored in the repo. Set environment variables before starting the backend:

| Variable | Default |
|---|---|
| `DB_URL` | `jdbc:mysql://localhost:3306/wayline?createDatabaseIfNotExist=true&serverTimezone=Asia/Kolkata` |
| `DB_USERNAME` | `root` |
| `DB_PASSWORD` | *(empty)* |

PowerShell: `$env:DB_PASSWORD = "your-mysql-password"`   ·   macOS/Linux: `export DB_PASSWORD=your-mysql-password`

## 2. Backend
```
cd backend
mvn spring-boot:run        # http://localhost:8080
mvn test                   # unit tests (no database needed)
```

## 3. Frontend
```
cd frontend
npm install
npm start                  # http://localhost:4200  (API calls proxied to :8080)
```
Open http://localhost:4200. Start the backend first.

## Try it
1. Search "Goa", pick dates, open a hotel, review total + cancellation terms, enter name/email, confirm.
2. Copy the reference, go to **Manage booking**, look it up with the same email, cancel.
3. See Smart Dates: Lakeview Residency (Udaipur) has only 2 rooms. Book it twice for the same dates, then open it for those dates a third time.

## AI assistance disclosure
Claude (Anthropic) was used to plan the architecture, generate the first draft of the code, tests and documentation. All code was reviewed and run by the author, who can explain every part.
