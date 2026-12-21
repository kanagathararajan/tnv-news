# TNV News - User Manual (IEEE 1063)

**User Manual**
**TNV News (Tamil Nadu Volunteers Platform) Version 1.0**
Prepared on 24 October 2026.
Format follows IEEE 1063-2001 (Software User Documentation)

## Identification Data

| Item | Detail | 
| ----- | ----- | 
| **Product** | TNV News | 
| **Organization** | Tamil Nadu Volunteers (TNV) | 
| **Version** | 1.0 | 
| **Document** | User Manual | 
| **Audience** | General Readers, Volunteer Authors, District Admins, Super Admins | 

## How to Use This Manual

Identify your user role and navigate directly to the relevant operating section:

| Role | Guide Section | 
| ----- | ----- | 
| Readers & Visitors | **Part A** | 
| Volunteer Authors & Content Creators | **Part B** | 
| District Administrators | **Part C** | 
| Super Administrators | **Part D** | 

## 1. Introduction

### 1.1 Overview
TNV News is a digital news and community journalism web platform managed by **Tamil Nadu Volunteers (TNV)**. It enables district-wise news publishing across all 35 districts of Tamil Nadu. Readers can browse stories, filter by district, view popular articles, like, comment, save stories, and receive email alerts. Volunteers can submit news stories for review by designated District Admins and Super Admins.

### 1.2 System Requirements
* Desktop, tablet, or smartphone device with an active web browser (Chrome, Firefox, Safari, Edge).
* Active internet connection.

---

## Part A. For Readers & Visitors

### A1. Browsing District News
1. Open the TNV News web application in your browser.
2. Use the navigation bar or district selector menu to view stories from any of the **35 Tamil Nadu districts**.
3. View top stories featured in the **Homepage Hero Carousel**.

### A2. Reading Popular Posts
1. Click **Popular Posts** from the main menu.
2. Articles are dynamically ordered based on combined reader engagement ($Likes + Comments$).

### A3. Likes, Comments, and Bookmarks
1. Select any article card to open the full detailed view.
2. Click **Like** to record your support (requires login).
3. Scroll down to the discussion section to post **Comments**.
4. Click **Save Article** to bookmark stories to your personal **Saved Articles** list.

### A4. Managing Email Subscriptions
1. Log into your account and navigate to the **Saved & Subscriptions** page.
2. Select your preferred Tamil Nadu district and click **Subscribe**.
3. You will receive automatic email updates whenever new stories are published in that district.

---

## Part B. For Volunteer Authors

### B1. Account Registration and Authentication
1. Click **Register** on the application menu, fill in your Name, Email, and Password, and register.
2. Log in using your email and password credentials.

### B2. Submitting a News Article
1. Click **Submit Article** or **Create Article** in the user bar.
2. Fill out the submission form:
   * **Headline / Title:** Enter a clear news title.
   * **District:** Select the relevant Tamil Nadu district.
   * **Cover Image:** Upload a relevant photo.
   * **Content:** Enter the story description.
3. Click **Submit Article**.
4. The article status will set to **Pending Review**.

### B3. Checking Submission Status
1. Open your **Author Profile / Dashboard**.
2. View your submitted stories and their review statuses:
   * **Pending:** Under review by District or Super Admin.
   * **Approved:** Published live on the platform.
   * **Rejected:** Declined during moderation.

---

## Part C. For District Administrators

### C1. Admin Access
1. Log in using an account with `district_admin` privileges.
2. Click **Admin Dashboard** in the navigation bar.

### C2. Reviewing & Moderating Articles
1. Open the **Pending Queue** tab.
2. Locate pending submissions assigned to your managed district(s).
3. Review the article details and click **Approve** to publish live, or **Reject** to decline the submission.

---

## Part D. For Super Administrators

### D1. User & Role Management
1. Access the **Admin Dashboard** and select **User Management**.
2. Locate a user account by email.
3. Update permissions using the role dropdown (`user`, `district_admin`, `super_admin`).

### D2. Assigning District Administrators
1. Navigate to **District Assignments** in the admin menu.
2. Select an admin user and assign them to manage one or more specific Tamil Nadu districts.

### D3. Managing Homepage Hero Carousel
1. Navigate to the **Articles Inventory** panel.
2. Toggle the **Featured** switch on any published article to immediately feature it in the homepage carousel.

---

## 2. Installation & Developer Setup Guide

### 2.1 Prerequisites
* Node.js v18+ (for React Frontend toolchain)
* Python v3.10+ (for API Backend)
* Supabase

### 2.2 Backend Setup (Python API)
```bash
# Navigate to backend directory
cd backend

# Setup environment variables
cp .env.example .env

# Install Python dependencies
pip install -r requirements.txt

# Run database schema migrations / seed scripts
python db_init.py

# Start Python API server
python main.py
```

### 2.3 Frontend Setup (React Application)
```bash
# Navigate to frontend directory
cd frontend

# Install packages
npm install

# Start React development server
npm start
```

---

## 3. Troubleshooting & FAQ

| Problem | Cause | Solution |
| :--- | :--- | :--- |
| **Login Failure** | Incorrect email/password combination | Verify credentials and re-enter password. |
| **Upload Error** | Unsupported file format or large file size | Upload PNG/JPEG images under 5MB. |
| **Pending Articles Not Displaying** | District Admin not assigned to the submitted district | Verify district assignment settings under Super Admin control. |
| **Email Alerts Undelivered** | Invalid SMTP environment configuration | Verify SMTP host, port, and password settings in `.env`. |
