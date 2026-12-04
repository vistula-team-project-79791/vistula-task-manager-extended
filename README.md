# Task Manager Extended

**Name and surname:** Furkan Çokpınar  
**Student ID:** 79791

**Live application:** https://vistula-team-project-79791.github.io/vistula-task-manager-extended/

## About the project

This is a web application for managing tasks. You can add, edit, complete and delete tasks, create categories, and filter tasks by category and status. The data is stored in Supabase. The statistics page shows how many tasks are completed and how many tasks each category has.

## Database

The database has two tables. They are created in `database.sql`.

`categories`

- `id` (BIGINT): primary key, generated automatically
- `name` (TEXT): name of the category, required

`tasks`

- `id` (BIGINT): primary key, generated automatically
- `title` (TEXT): title of the task, required
- `description` (TEXT): optional
- `completed` (BOOLEAN): `false` for a new task
- `category_id` (BIGINT): foreign key that references `categories.id`

### How the tables are connected

One category can contain many tasks, but a task belongs to only one category. This is a one-to-many relationship, and it is created with the `category_id` foreign key.

## Example REST API requests

The address of the API is `https://ltopmmatxkosuxtlbniz.supabase.co/rest/v1`. The public key from `config.json` is sent in the `apikey` header.

```
GET   /categories?select=*                 all categories
POST  /categories                          new category, body: {"name": "Sport"}
GET   /tasks?select=*,categories(name)     tasks with their category names
GET   /tasks?category_id=eq.1              tasks from the University category
GET   /tasks?completed=eq.false            incomplete tasks
PATCH /tasks?id=eq.1                       update a task, body: {"category_id": 2}
```

## Teamwork

I worked with student 79842. We added a statistics page to each other's repository:

- Pull Request merged in my repository: https://github.com/vistula-team-project-79791/vistula-task-manager-extended/pull/1
- My Pull Request in my partner's repository: https://github.com/vistula-team-project-79842/vistula-task-manager-extended/pull/1
