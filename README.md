# TDDD27_2026

# Collaborative Project Management App

## Project Overview

A web application for managing personal and collaborative projects. Users can create projects, manage tasks, log worked hours, track progress, interact through an event-based activity timeline, receive in-app notifications, and view weekly project reports and analytics on the dashboard.

The system goes beyond basic CRUD by generating activity events from user actions, calculating progress from worked hours and assigned hours, and producing weekly project summaries that are visible in the project overview. This project addresses that gap by integrating personal and team work, event-driven discussion, notification handling, workload planning, and analytics into one coherent system.

---

## Features

### 1. User Account Management

- Register account
- Log in and log out
- Edit and update profile settings
- Delete account

---

### 2. Project Management

- Create personal project
- Create collaborative project
- Convert a personal project into a collaborative project by adding members
- Edit project details
- Delete project

Personal projects have the same main features as collaborative projects, including tasks, worked-hour tracking, activity timeline, overview analytics, and weekly reporting. The only difference is that personal projects do not include assigned members.

---

### 3. Task Management

Each project can contain multiple tasks.

**Every task includes:**
- Description
- Created date
- End date
- Worked hours
- Status: `pending` | `started` | `completed`

**Collaborative tasks additionally include:**
- Assigned member

---

### 4. Event-Based Activity Timeline

Each project contains an activity timeline that also serves as the project discussion page.

**The system auto-generates a post for each important event, including:**
- Project was created
- A member was added to the project
- A task was created
- A task was assigned to a member
- A task status was changed
- Worked hours were logged for a task
- A task was completed (including who completed it, hours used, and completion date)

**Project members can:**
- edit tasks (such as marking task as started/completed/not started etc. and other task related actions)
- Comment on activity posts
- Like activity posts

---

### 5. Notifications

Users receive in-app notifications when:
- They are assigned to a collaborative task
- A comment is added on a relevant activity post

---

### 6. Project Overview

Each project contains an Overview page displaying:
- Project summary
- Progress bar based on task completion
- Assigned hours vs logged hours per member
- Latest weekly report

**The weekly report includes:**
- Task names worked on during the week
- Work hours logged per member
- Current project progression

> The weekly report is displayed in the Project Overview — not inside the activity timeline.

---

### 7. Dashboard

The main dashboard shows the logged-in user's activity across all projects:
- Total worked hours on personal projects
- Total worked hours on collaborative projects
- List of ongoing projects
- Progress indicators per active project

---

## Project Rules

- Only project members can view and interact with collaborative project content.
- The project owner may optionally assign planned work hours to each member when creating or updating a collaborative project.
- The system calculates per-member progress by comparing assigned hours with logged task hours.
- Personal projects do not include assigned members but otherwise share all main features with collaborative projects.

---

## Technical Specification

### Stack

| Layer | Technology |
|---|---|
| Frontend | Angular with TypeScript |
| Backend | Node.js with Express |
| Database | PostgreSQL |
| ORM | Prisma |
| Authentication | Auth0 |

### Libraries and Tools

**Frontend (Angular)**
- Angular Router — page and route navigation
- Reactive Forms — login, registration, project, and task forms
- HttpClient — API communication
- Chart.js or ngx-charts — dashboard analytics charts
- Tailwind CSS or Angular Material — UI styling

**Backend (Node.js / Express)**
- Express/Hono — HTTP routing and middleware

- Prisma/Drizzle — database ORM
- bcrypt — password hashing
- jsonwebtoken — JWT authentication
- zod — request validation
- date-fns — date formatting and weekly report generation

---


## Requirements

### Functional Requirements

- Users must authenticate before accessing project data.
- Users can create, update, and delete personal and collaborative projects.
- Users can create and manage tasks inside projects.
- The system must automatically generate activity posts for important project and task events.
- The system must calculate project progress from task completion and worked hours.
- The system must generate a weekly report visible in the project overview.
- Notifications must be delivered when a user is assigned a task or receives a comment.
- Only project members may view and interact with collaborative project content.

### Non-Functional Requirements

- Responsive UI for both desktop and mobile.
- Form validation with clear error messages.
- Secure authentication and route authorization.
- Clean normalized database schema.
- Deployed live version accessible via a public URL for portfolio use.

---

## Deliverables

### Minimum Viable Product (MVP)

- [ ] User authentication (register, login, logout, delete account)
- [ ] Personal and collaborative projects
- [ ] Task CRUD with status and worked hours
- [ ] Event-based activity timeline with comments and likes
- [ ] In-app notifications
- [ ] Project overview with weekly report
- [ ] Dashboard with worked-hour analytics and project progress


### Success Criteria

- A user can register, log in, and manage projects.
- A project can contain tasks with worked hours and status tracking.
- Important actions appear automatically in the activity timeline.
- Weekly reports are visible in the project overview.
- Collaborative users receive notifications for assignments and comments.
---


## Milestones

| Milestone | Week |
|---|---|
| Project setup and planning complete | 15 |
| Authentication complete | 16 |
| Projects and tasks complete | 17-18 |
| Collaboration and activity timeline complete | 19 |
| Notifications and project overview complete | 20 |
| Dashboard complete | 21 |
| Final deployed version ready | 22 |

---