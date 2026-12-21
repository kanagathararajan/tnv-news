# TNV News - Software Requirements Specification (IEEE 29148)

**Software Requirements Specification**
**TNV News (Tamil Nadu Volunteers E-Paper & News Platform) Version 1.0**
Prepared on 24 October 2026.
Format follows ISO/IEC/IEEE 29148:2018 (successor to IEEE 830-1998)

Items marked [Implemented] exist in the current codebase. Items marked [Planned] are in the backlog. Items marked [Assumption] need confirmation from the project owner.

---

## Revision History

| Version | Date | Author | Description |
| :--- | :--- | :--- | :--- |
| 0.1 | 21 Oct 2026 | Delivery Team | Initial scope alignment and requirements draft |
| 1.0 | 24 Oct 2026 | TNV Engineering | Updated SRS specifying React frontend, Python backend, and Tamil Nadu Volunteers scope |

---

## 1. Introduction

### 1.1 Purpose
This document specifies the functional and non-functional requirements of **TNV News**, a news and volunteering media platform operated by **Tamil Nadu Volunteers (TNV)**. It covers district-wise news aggregation across all 35 districts of Tamil Nadu, volunteer/author article submission and approval workflows, user engagement, email subscription notifications, and role-based administrative control.

### 1.2 Scope
The system provides a news platform managed by Tamil Nadu Volunteers. It includes:
* A modern React SPA user interface (hero featured carousel, district filtering, popular news ranking, article detailed view, saved items);
* A Python REST API backend (FastAPI / Django / Flask framework);
* User authentication and role-based access control (Visitor, Registered Volunteer/User, District Admin, Super Admin);
* Article lifecycle management (Draft Submission $\rightarrow$ Pending Review $\rightarrow$ Approved / Rejected);
* Social engagement features (Likes, Threaded Comments, Save/Bookmark);
* Email subscription notifications for new published stories via SMTP / Python email services;
* Administrative dashboard for content moderation, user role escalation, and district admin assignments.

### 1.3 Definitions, Acronyms and Abbreviations

| Term | Meaning |
| :--- | :--- |
| **TNV** | Tamil Nadu Volunteers |
| **RBAC** | Role-Based Access Control |
| **JWT** | JSON Web Token for authenticated request handling |
| **SPA** | Multiple Page Application (React) |
| **SMTP** | Simple Mail Transfer Protocol |
| **SRS** | Software Requirements Specification |

### 1.4 References
1. ISO/IEC/IEEE 29148:2018, Systems and software engineering - Requirements engineering.
2. TNV News - Project Scope and Acceptance Criteria, Version 1.0 (21 October 2026).
3. IEEE 830-1998, Recommended Practice for Software Requirements Specifications.

### 1.5 Overview
Section 2 details the product context, user classes, and operating conditions. Section 3 outlines functional and non-functional specifications. Section 4 defines verification criteria, and Section 5 identifies open issues.

---

## 2. Overall Description

### 2.1 Product Perspective
TNV News is a full-stack web application designed for Tamil Nadu Volunteers. The architecture pairs a React client frontend with a Python REST API service, backed by Supabase for transactional data storage and local/cloud storage for media uploads.

| Component | Technology / Interface |
| :--- | :--- |
| **Frontend UI** | React.js Single Page Application |
| **Backend Service** | Python REST API Framework |
| **Database** | Supabase database |
| **Email Service** | Python SMTP module / Nodemailer integration |Gmail authentication 
| **Storage Engine** | Local server filesystem (`public/uploads/`) or Object Storage |

### 2.2 Product Functions (Summary)
1. Publish and moderate regional volunteer news across 35 Tamil Nadu districts.
2. Display featured stories in a responsive homepage hero carousel.
3. Order stories dynamically as "Popular Posts" based on combined engagement ($Score = Likes + Comments$).
4. Allow users to register, log in, submit news, like, comment, bookmark, and manage email alerts.
5. Provide administrative interfaces for role escalation, district admin assignments, and content moderation queues.

### 2.3 User Classes and Characteristics

| User Class | Description | Technical Skill |
| :--- | :--- | :--- |
| **Visitor** | Public reader browsing district news and featured articles | Low |
| **Registered User / Volunteer** | Authenticated user capable of submitting stories, commenting, saving, and liking | Low |
| **District Admin** | Moderator reviewing and approving news submissions for assigned districts | Medium |
| **Super Admin** | Platform executive managing system roles, featured stories, and district assignments | Medium |
| **DevOps / Engineer** | Technical operator maintaining the Python API, React app, and Supabase database | High |

### 2.4 Operating Environment
* **Frontend:** Modern Web Browsers (Chrome, Edge, Safari, Firefox) running React SPA.
* **Backend Runtime:** Python v3.10+ host environment.
* **Database Host:** Supabase

### 2.5 Design and Implementation Constraints
* The frontend must be implemented in **React**.
* The backend API must be built in **Python**.
* Platform branding must explicitly reflect **Tamil Nadu Volunteers (TNV)**.
* Passwords must be securely hashed prior to database persistence.
* REST API endpoints must communicate via standard JSON contracts.

### 2.6 Assumptions and Dependencies
* Operational coverage extends across all 35 Tamil Nadu districts.
* The host environment has network access to send outbound emails via SMTP.

---

## 3. Specific Requirements

### 3.1 External Interface Requirements

#### 3.1.1 User Interfaces
* **UI-1** The React client interface shall be mobile-responsive (360px to 1920px). [Implemented]
* **UI-2** Navigation shall provide persistent access to Homepage, District Categories, Popular Posts, Saved Articles, and Auth/Profile pages. [Implemented]
* **UI-3** Admin dashboard shall feature dedicated interfaces for pending review queues, user administration, and district assignments. [Implemented]

#### 3.1.2 Software Interfaces
* **SI-1** Python backend shall communicate with  via standard database drivers/ORMs.
* **SI-2** Python email services shall dispatch alerts via SMTP credentials provided in server environment configurations (`.env`).

---

### 3.2 Functional Requirements

#### 3.2.1 Public News Portal
| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| **FR-PUB-01** | The system shall display a homepage hero carousel featuring active stories managed by Super Admin. | High | Implemented |
| **FR-PUB-02** | The system shall categorize news across all 35 Tamil Nadu districts. | High | Implemented |
| **FR-PUB-03** | The system shall display single article detail views containing media, author credentials, district tags, publish date, likes, and comments. | High | Implemented |
| **FR-PUB-04** | The system shall generate a "Popular Posts" feed calculated dynamically using engagement metrics ($Score = Likes + Comments$). | High | Implemented |

#### 3.2.2 User Authentication & Profiles
| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| **FR-AUT-01** | Volunteers and users shall register using name, email, and password. | High | Implemented |
| **FR-AUT-02** | Users shall authenticate using credentials, receiving a signed JWT token for session persistence. | High | Implemented |
| **FR-AUT-03** | User passwords shall be salted and stored as secure hash digests. | High | Implemented |
| **FR-AUT-04** | The Python API shall expose a `/api/auth/me` endpoint to validate current session context. | High | Implemented |

#### 3.2.3 Article Submission & Moderation
| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| **FR-ART-01** | Registered users shall submit news specifying title, content, target district, and optional media upload. | High | Implemented |
| **FR-ART-02** | Submissions shall enter a `pending` review state upon creation. | High | Implemented |
| **FR-ART-03** | District Admins shall review, approve, or reject pending articles belonging to their assigned Tamil Nadu districts. | High | Implemented |
| **FR-ART-04** | Super Admins shall review, approve, or reject articles across all 35 districts. | High | Implemented |
| **FR-ART-05** | Authors shall view their personal submission history and track review statuses (`pending`, `approved`, `rejected`). | Medium | Implemented |

#### 3.2.4 User Engagement & Subscriptions
| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| **FR-ENG-01** | Authenticated users shall toggle 'Like' status on published articles. | High | Implemented |
| **FR-ENG-02** | Authenticated users shall post comments on published articles. | High | Implemented |
| **FR-ENG-03** | Authenticated users shall bookmark articles and review them on a dedicated "Saved Articles" page. | Medium | Implemented |
| **FR-SUB-01** | Users shall manage email subscription settings for specific districts. | Medium | Implemented |
| **FR-SUB-02** | The Python service shall trigger automatic email notifications to subscribed users upon new article approval. | Medium | Implemented |

#### 3.2.5 Administration
| ID | Requirement | Priority | Status |
| :--- | :--- | :--- | :--- |
| **FR-ADM-01** | Super Admin shall manage user roles (`user`, `district_admin`, `super_admin`). | High | Implemented |
| **FR-ADM-02** | Super Admin shall assign District Admins to specific Tamil Nadu districts. | High | Implemented |
| **FR-ADM-03** | Super Admin shall toggle article `featured` status for homepage carousel inclusion. | Medium | Implemented |

---

### 3.3 Non-Functional Requirements

#### 3.3.1 Performance
* **NFR-PERF-01** React frontend dynamic pages shall load REST API responses in under 1.5 seconds under standard network conditions.
* **NFR-PERF-02** Article queries shall leverage indexed fields (`district_id`, `status`, `created_at`).

#### 3.3.2 Security
* **NFR-SEC-01** API authorization shall be enforced on protected endpoints using JWT authentication header validation middleware/decorators.
* **NFR-SEC-02** Database passwords, secret keys, and SMTP credentials shall reside exclusively in `.env` configurations.

---

## 4. Verification

| Requirement Area | Verification Method |
| :--- | :--- |
| **React UI & Carousel** | Component rendering test and dynamic REST endpoint integration verification |
| **Authentication & RBAC** | Testing JWT tokens across user, district admin, and super admin authorization levels |
| **Moderation Flow** | User submission $\rightarrow$ pending queue verification $\rightarrow$ District Admin approval validation |
| **Engagement & Popularity**| Verification of engagement calculation ($Likes + Comments$) on popular posts view |

---

## 5. Open Issues

1. Evaluate migration of uploaded media files to cloud object storage (e.g., AWS S3) for high-scale media distribution.
2. Add password reset token generation via email workflow.
