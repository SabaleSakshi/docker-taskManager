# 🐳 Full Stack Task Manager (Dockerized)

## 🚀 Project Overview

This is a full-stack Task Manager application built using:

* React (Frontend)
* Node.js + Express (Backend)
* MongoDB (Database)

The application is fully containerized using Docker and managed with Docker Compose.

---

## 🧠 Features

* Add tasks
* View tasks
* Delete tasks
* Persistent data using Docker volumes

---

## 🐳 Docker Concepts Used

* Docker Images (build, push, pull)
* Containers
* Port Mapping
* Volumes (data persistence)
* Docker Compose (multi-container setup)

---

## 📦 Project Structure

```
task-manager/
 ├── frontend/
 ├── backend/
 ├── docker-compose.yml
```

---

## ⚙️ How to Run

### 1. Clone Repository

```
git clone https://github.com/<your-username>/task-manager.git
cd task-manager
```

### 2. Run Project

```
docker-compose up --build
```

---

## 🌍 Access Application

* Frontend: http://localhost:3000
* Backend: http://localhost:5000

---

## 📤 Docker Hub Images

* Backend: sabalesakshi/backend
* Frontend: sabalesakshi/frontend

---

## 💡 Interview Explanation

This project demonstrates containerization of a full-stack application using Docker. Each service runs in its own container, and Docker Compose is used to manage communication between services.

---
