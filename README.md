# TDDD27_2026

# Collaborative Project Management App - TeamUp

Project Demonstration Link : https://youtu.be/_T2bUAvsvfg
Code Demonstration Link: https://youtu.be/zjehkCTkEOg

## Project Overview

A full-stack web application for managing personal and collaborative projects. Users can create projects, manage tasks, log worked hours, track progress, interact through a real-time event-based activity timeline, receive in-app notifications, and view weekly project reports and analytics on the dashboard.

The system goes beyond basic CRUD by generating activity events from user actions in real time using Pusher WebSockets, automatically producing weekly project reports via a scheduled cron job, calculating progress from task completion and worked hours, and delivering instant in-app notifications. This project integrates personal and team work, event-driven discussion, real-time collaboration, role-based access control, workload planning, and analytics into one coherent system.

---

## Features

### 1. User Account Management

- Register account via Auth0
- Log in and log out
- Edit and update profile settings (name, display name, avatar, timezone, email)
- Change password via Auth0 Management API
- Account data persisted in PostgreSQL via Drizzle ORM

---

### 2. Project Management

- Create personal project
- Create collaborative project with members and roles
- Convert a personal project into a collaborative project by adding members
- Edit project details (name, description, status, planned hours)
- Delete project
- Role-based access: managers can edit and delete, moderators can manage tasks and members, members can only interact

Personal projects share all main features with collaborative projects. The only difference is that personal projects do not include assigned members.

---

### 3. Task Management

Each project can contain multiple tasks.

**Every task includes:**
- Title
- Description
- Created date
- End date (optional)
- Worked hours
- Status: `not started` | `pending` | `started` | `completed`

**Collaborative tasks additionally include:**
- Assigned member (chosen from project members)

**Role-based task editing:**
- Managers and moderators: full edit access (title, description, end date, assigned member, status, hours)
- Members: can update status and worked hours only

---

### 4. Event-Based Activity Timeline

Each project contains a real-time activity timeline that also serves as the project discussion page.

**The system auto-generates a post for each important event, including:**
- Project was created
- A member was added to the project
- A task was created
- A task was assigned to a member
- A task status was changed (with who changed it and when)
- Worked hours were logged for a task
- A weekly report was generated (manual or automatic)

**Project members can:**
- Comment on activity posts
- Like activity posts

**Real-time updates:**
- All activity posts, comments, and likes update instantly across all connected browsers using Pusher WebSockets — no page refresh required

---

### 5. Notifications

Users receive in-app notifications for all project activity events including:
- Task created
- Task assigned to them
- Task status changed
- Hours logged
- Member added
- Comment added on an activity post
- Weekly report generated

**Notification features:**
- Real-time badge counter in sidebar updates instantly via Pusher
- Notifications page shows all notifications with read/unread state
- Click a notification to navigate directly to the relevant project activity
- Mark individual or all notifications as read
- Self-notifications are skipped (you don't get notified of your own actions)

---

### 6. Weekly Reports

Each project automatically generates a weekly report when 7 days have passed since the last report.

**Report generation:**
- Automatic: a cron job runs daily at midnight and generates reports for all qualifying projects
- Manual: managers and moderators can trigger report generation on demand

**Each weekly report includes:**
- Report period (week start and end date, relative to project creation date)
- Project progress percentage
- List of project members with roles
- Tasks completed during the week (with assigned member name and email)
- Tasks overdue (past end date and not completed)

**Report access:**
- Reports are listed in the project detail sidebar as a dropdown
- Each report opens in a modal
- Reports can be printed or saved as PDF from the modal

---

### 7. Dashboard

The main dashboard shows the logged-in user's activity across all projects with data visualizations:

- **Stats row**: total worked hours, personal hours, collaborative hours, active project count
- **Donut chart**: personal vs collaborative hours breakdown (Chart.js)
- **Stacked bar chart**: task status distribution across all projects with hover tooltips
- **Ongoing projects**: progress bars per active project with quick navigation
- **Recent activity feed**: latest activity events across all projects, clickable to navigate
- **My tasks**: tasks assigned to the current user that are not yet completed

---

## Role-Based Access Control

| Action | Manager | Moderator | Member |
|--------|---------|-----------|--------|
| View project | ✓ | ✓ | ✓ |
| Edit project details | ✓ | ✗ | ✗ |
| Delete project | ✓ | ✗ | ✗ |
| Add/remove members | ✓ | ✓ | ✗ |
| Change member roles | ✓ | ✗ | ✗ |
| Create tasks | ✓ | ✓ | ✗ |
| Edit task (all fields) | ✓ | ✓ | ✗ |
| Update task status/hours | ✓ | ✓ | ✓ |
| Delete tasks | ✓ | ✓ | ✗ |
| Generate reports | ✓ | ✓ | ✗ |
| View reports | ✓ | ✓ | ✓ |
| Comment and like | ✓ | ✓ | ✓ |

---

## Technical Specification

### Stack

| Layer | Technology |
|---|---|
| Frontend | Angular 21 + TypeScript |
| Backend | Node.js + Hono |
| Database | PostgreSQL |
| ORM | Drizzle ORM |
| Authentication | Auth0 (JWT + Management API) |
| Real-time | Pusher WebSockets |

### Libraries and Tools

**Frontend (Angular)**
- Angular Router — page and route navigation with lazy loading and route guards
- HttpClient — API communication with auth interceptor
- @auth0/auth0-angular — Auth0 SDK integration
- Chart.js + ng2-charts — dashboard donut chart and stacked bar chart
- pusher-js — real-time client for activity and notification updates
- Tailwind CSS — utility-first styling
- Angular Signals — reactive state management

**Backend (Node.js + Hono)**
- Hono — lightweight TypeScript-first HTTP framework
- Drizzle ORM — type-safe database access with SQL-like queries
- Drizzle Kit — schema generation and database migrations
- jose — JWT verification against Auth0 JWKS endpoint
- zod + @hono/zod-validator — request body validation
- pusher — server-side Pusher event triggers
- node-cron — scheduled weekly report generation
- dotenv — environment configuration
- postgres — PostgreSQL client driver

**Third-party Services**
- Auth0 — authentication, user management, and password change via Management API
- Pusher — real-time WebSocket event broadcasting

---

## Database Schema

| Table | Description |
|---|---|
| users | User profiles linked to Auth0 sub |
| projects | Personal and collaborative projects |
| project_members | User-project memberships with roles |
| tasks | Tasks within projects |
| activity_posts | Auto-generated event posts per project |
| comments | Comments on activity posts |
| likes | Likes on activity posts |
| notifications | Per-user notifications with read state |
| weekly_reports | Stored weekly report snapshots per project |

---

## Requirements

### Functional Requirements

- Users must authenticate via Auth0 before accessing any project data.
- Users can create, update, and delete personal and collaborative projects.
- Users can create and manage tasks inside projects with role-based restrictions.
- The system must automatically generate activity posts for all important project and task events.
- The system must deliver real-time activity and notification updates to all connected clients via Pusher.
- The system must automatically generate weekly reports for projects older than 7 days.
- Notifications must be delivered in real time when project events occur.
- Only project members may view and interact with project content.
- Role-based access must be enforced on both frontend and backend.

### Non-Functional Requirements

- Responsive UI for both desktop and mobile.
- Form validation with clear error messages on all forms.
- Secure authentication and route authorization via JWT middleware.
- Clean normalized database schema with cascade deletes.
- Real-time updates without page refresh using Pusher.js.

---

## Milestones Completed

| Milestone | Status |
|---|---|
| Project setup and planning | ✅ Complete |
| Authentication (Auth0 + user sync) | ✅ Complete |
| Projects and tasks | ✅ Complete |
| Role-based access control | ✅ Complete |
| Activity timeline (auto-posts, comments, likes) | ✅ Complete |
| Real-time updates via Pusher | ✅ Complete |
| Notifications (real-time badge + page) | ✅ Complete |
| Weekly reports (auto + manual, PDF print) | ✅ Complete |
| Dashboard with charts | ✅ Complete |
| Password change via Auth0 Management API | ✅ Complete |