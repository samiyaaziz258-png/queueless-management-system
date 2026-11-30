# QueueLess — Smart Digital Queue Management System

**Your turn, without the wait.**

QueueLess is a real-time digital queue management system designed to make service queues more organized and convenient.

It allows customers to join service queues remotely, receive a unique digital token and track their queue progress without having to wait physically at the counter. Administrators can manage services and customer queues through a centralized dashboard.

## The Problem

Traditional queue systems often involve:
- Long and unpredictable waiting times.
- No clear visibility into queue progress.
- Customers having to remain physically present.
- Manual queue management for service staff.

## Solution

QueueLess provides a digital alternative to traditional queue management.

Customers can join available service queues online and track their tickets, while administrators manage customer flow through an admin dashboard.

## Features

### Customer Features
- Browse available service counters.
- Join a service queue remotely.
- Receive a unique digital token.
- Track ticket status using a private tracking reference.
- Monitor queue position and progress.
- Cancel an eligible waiting ticket.

### Admin Features
- Administrator authentication.
- Dashboard with queue statistics.
- Manage organizations and services.
- View and manage customer queues.
- Call the next customer.
- Complete or skip customer tickets.
- Monitor queue activity.

## Technology Stack

- **Frontend:** React.js and TypeScript
- **Build Tool:** Vite
- **Styling:** Tailwind CSS
- **Backend and Database:** Firebase Firestore
- **Authentication:** Firebase Authentication
- **Icons:** Lucide React

## How It Works

1. A customer opens QueueLess.
2. The customer selects an available service.
3. The customer joins the queue and receives a digital token.
4. A private tracking reference allows the customer to check ticket progress.
5. An administrator manages the queue through the Admin Portal.
6. Queue status updates are reflected in the customer's ticket.

## Security and Privacy

QueueLess uses Firebase Authentication and Firestore security rules to control access to administrative functions and queue data.

- Administrative operations are restricted to authorized administrators.
- Customer queue listings are restricted to administrators.
- Individual ticket lookup uses a high-entropy tracking reference.
- Customers can only perform permitted cancellation actions on eligible tickets.
- Firestore rules include a default-deny security policy.

## Design

QueueLess uses a consistent, user-friendly visual identity:

- Deep forest green as the primary colour.
- Warm orange for important actions.
- Soft off-white backgrounds.
- Clean white cards and simple navigation.

## Project Status

The core customer and administrator workflows have been implemented and manually tested.

The project is currently undergoing final preparation and deployment work.

## Future Improvements

Potential future enhancements include:
- Estimated waiting-time predictions.
- SMS and WhatsApp notifications.
- More detailed queue analytics.
- Additional service-provider integrations.

## Project

**QueueLess — A smarter way to manage queues.**
**website live url**
https://samiyaaziz258-png.github.io/queueless-management-system/
