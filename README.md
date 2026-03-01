# 🌟 Goalscape Quest

Goalscape Quest is a gamified productivity dashboard designed to help users manage daily tasks, track deep focus sessions, and maintain long-term momentum through AI-powered motivation and RPG-inspired progression.

## 🚀 Features

### ⚔️ Quest Management
- **Daily Quests**: Manage your immediate tasks with priorities and sub-objectives.
- **Long Task Manager**: Break down epic projects into animated milestones with visual progress tracking.
- **Daily Reset**: Choose how to handle yesterday's tasks every morning.

### ⏱️ Focus Arsenal
- **Focus Zone Timer**: Pomodoro-style timer with a "Tough Love" mode option.
- **ADHD Checkpoint Timer**: Intervals designed for neurodivergent focus with checkpoint rewards.
- **Mission Timer**: High-stakes "Mission Passed/Failed" sessions with rewards and penalties.
- **Goal-Oriented Timer**: Allocate blocks of time for study vs. free time.
- **Distraction Alarm**: An inactivity monitor that alerts you if you've been idle for too long.

### 🧠 AI Integration (Genkit)
- **Motivational Quotes**: Generates dynamic quotes based on your chosen mood (Supportive or Tough Love).
- **Regret Reflections**: Log moments of regret and receive gentle, mindful AI feedback to help you move forward.

### 🏆 Gamification
- **Points & Ranks**: Earn points for focus time and level up your overall rank.
- **Skill Tree**: Unlock professional and personal skills by completing related tasks.
- **Rewards Store**: Spend your hard-earned focus points on custom "guilt-free" rewards.
- **Dopamine Tracker**: Log and visualize your dopamine sources to identify healthy vs. unhealthy habits.

### 📊 Analytics
- **Hourly Activity Bar**: Heatmap of your focus intensity throughout the day.
- **Productivity Balance**: A "profit/loss" visualization based on your focus vs. wasted time.
- **Cost of Distraction**: Calculates the monetary value of lost time based on your hourly rate.

---

## 🛠️ Getting Started

### Prerequisites
- Node.js 20+
- Google Gemini API Key (for AI features)

### Local Development

1. **Clone the repository**:
   ```bash
   git clone https://github.com/ibrahemElshal/Goalscape-Quest.git
   cd Goalscape-Quest
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Set up environment variables**:
   Create a `.env` file in the root:
   ```env
   GOOGLE_GENAI_API_KEY=your_api_key_here
   ```

4. **Run the development server**:
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) in your browser.

### 🐳 Running with Docker

1. **Build and run the container**:
   ```bash
   docker-compose up --build
   ```

2. **Access the app**:
   The app will be available at [http://localhost:3000](http://localhost:3000).

---

## 📤 Pushing to GitHub

To upload your changes to GitHub, use the following commands in your terminal. We recommend using HTTPS to avoid SSH permission issues:

1. **Initialize Git (if not already done):**
   ```bash
   git init
   ```

2. **Add the remote repository:**
   ```bash
   git remote add origin https://github.com/ibrahemElshal/Goalscape-Quest.git
   ```

3. **Stage and commit your changes:**
   ```bash
   git add .
   git commit -m "Initialize project with gamified features and Docker support"
   ```

4. **Push to the main branch:**
   ```bash
   git push -u origin main
   ```

*Note: When prompted for a password, use a **GitHub Personal Access Token (PAT)** instead of your account password.*

---

## 🏗️ Tech Stack
- **Framework**: Next.js 15 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS
- **UI Components**: Radix UI / ShadCN
- **AI**: Genkit with Google Gemini
- **Icons**: Lucide React
- **Storage**: LocalStorage (Privacy-first, client-side only)

## 📄 License
This project is licensed under the MIT License.
