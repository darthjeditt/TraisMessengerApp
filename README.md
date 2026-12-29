# Trai's Messenger App

## Introduction

Trai's Messenger App is a modern, real-time chat application designed to provide seamless communication experiences. Built with the latest technologies, it offers a user-friendly interface, robust features, and high performance.

![](gifs/gif1.gif)

## Features

- **Real-Time Messaging**: Enjoy live conversations with minimal latency.
- **User Authentication**: Secure sign-up and login functionalities.
- **Message History**: Access your past conversations anytime.

![](gifs/gif2.gif)

## Technology Stack

- **Frontend**: React.js, Tailwind CSS
- **Backend**: Node.js, Express.js
- **Database**: MongoDB, running on `localhost:27017`
- **Testing**: Jest

## Setup Instructions

1. **Clone the repository**:
   ```bash
   git clone https://github.com/darthjeditt/TraisMessengerApp.git
   ```

2. **Install dependencies**:
   - For backend: 
     ```bash
     npm install   # run this in the main folder
     ```
   - For frontend: 
     ```bash
     cd chatapp-frontend && npm install
     ```

3. **Generate JWT Secret**:
   - Run `node chatapp-backend/genSecret.js` to generate a JWT secret code.
   - Create a `.env` file in the main folder.
   - Add the generated JWT secret code to the `.env` file as follows:
     ```
     JWT_SECRET=your_generated_secret
     ```

4. **Start the server**:
   ```bash
   npm start   # run this in the main folder
   ```

5. **Run the frontend**:
   ```bash
   cd chatapp-frontend && npm start
   ```

## Usage

After setting up, navigate to `localhost:3000` on your browser to access the ChatApp.

- **Login/Signup**: Create a new account or log in to an existing one.
- **Start Chatting**: Choose a user from the user list and start your conversation.

![](gifs/gif1.gif)
