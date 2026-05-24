CREATE TABLE "weekly_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"week_number" integer NOT NULL,
	"week_start" text NOT NULL,
	"week_end" text NOT NULL,
	"progress_percentage" integer DEFAULT 0 NOT NULL,
	"members_added" text DEFAULT '[]' NOT NULL,
	"tasks_completed" text DEFAULT '[]' NOT NULL,
	"tasks_overdue" text DEFAULT '[]' NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "weekly_reports" ADD CONSTRAINT "weekly_reports_project_id_projects_id_fk" FOREIGN KEY ("project_id") REFERENCES "public"."projects"("id") ON DELETE cascade ON UPDATE no action;