import {
  Sprout, TriangleAlert, UsersRound, Bot, BookOpen, ChartNoAxesColumnIncreasing,
  ClipboardList, MessageSquareText, Lightbulb
} from "lucide-react";
import { agrilinkImages } from "../constants/images";

export const farmerCards = [
  { title: "My Crops", description: "Track and monitor your crops.", action: "Go to Crops", to: "/farmer/crops", image: agrilinkImages.tomatoes, Icon: Sprout, tone: "green" },
  { title: "Report a Problem", description: "Identify and report agricultural issues.", action: "Report Now", to: "/farmer/problems", image: agrilinkImages.plant, Icon: TriangleAlert, tone: "orange" },
  { title: "Find Experts", description: "Get advice from agricultural specialists.", action: "Find Experts", to: "/farmer/experts", image: agrilinkImages.expert, Icon: UsersRound, tone: "green" },
  { title: "AI Assistant", description: "Get instant answers about your crops.", action: "Chat Now", to: "/farmer/ai", image: agrilinkImages.robot, Icon: Bot, tone: "green" },
  { title: "Knowledge Center", description: "Access farming guides and resources.", action: "Explore Library", to: "/farmer/knowledge", image: agrilinkImages.knowledge, Icon: BookOpen, tone: "green" },
  { title: "Recommendations", description: "Discover personalized farming advice.", action: "View Advice", to: "/farmer/recommendations", image: agrilinkImages.wheat, Icon: ChartNoAxesColumnIncreasing, tone: "green" }
];

export const expertCards = [
  { title: "Consultation Requests", description: "Review farmers looking for your expertise.", action: "Review Requests", to: "/expert/requests", image: agrilinkImages.expert, Icon: ClipboardList, tone: "green" },
  { title: "My Consultations", description: "Continue conversations with farmers.", action: "View Consultations", to: "/expert/consultations", image: agrilinkImages.tomatoes, Icon: MessageSquareText, tone: "green" },
  { title: "AI Assistant", description: "Research agricultural questions faster.", action: "Open Assistant", to: "/expert/ai", image: agrilinkImages.robot, Icon: Bot, tone: "green" },
  { title: "Recommendations", description: "Create practical advice for farmers.", action: "Manage Advice", to: "/expert/recommendations", image: agrilinkImages.wheat, Icon: Lightbulb, tone: "green" },
  { title: "Knowledge Center", description: "Browse and share trusted resources.", action: "Explore Library", to: "/expert/knowledge", image: agrilinkImages.knowledge, Icon: BookOpen, tone: "green" }
];

export const crops = [
  { id: "tomato", name: "Tomatoes", variety: "Roma · Greenhouse A", status: "Healthy", progress: 82, image: agrilinkImages.tomatoes, planted: "Mar 12, 2025", area: "1.2 acres" },
  { id: "olive", name: "Olive trees", variety: "Arbequina · North field", status: "Needs attention", progress: 64, image: agrilinkImages.olive, planted: "Feb 02, 2024", area: "3.5 acres" },
  { id: "wheat", name: "Wheat", variety: "Durum · Field 3", status: "Healthy", progress: 91, image: agrilinkImages.wheat, planted: "Oct 18, 2024", area: "5 acres" }
];

export const problems = [
  { id: "PR-1042", title: "Yellowing tomato leaves", crop: "Tomatoes · Greenhouse A", date: "Today", status: "Under review", priority: "High" },
  { id: "PR-1038", title: "Olive fruit fly concerns", crop: "Olive trees · North field", date: "Yesterday", status: "New", priority: "Medium" },
  { id: "PR-1031", title: "Uneven wheat growth", crop: "Wheat · Field 3", date: "May 16", status: "Resolved", priority: "Low" }
];

export const resources = [
  {
    title: "A practical guide to healthy tomato crops",
    category: "Crop care",
    read: "8 min read",
    image: agrilinkImages.tomatoes,
    description: "Healthy tomato crops start with well-drained soil, steady watering, and balanced nutrition. Regularly inspect leaves, stems, and fruit for changes in color or growth so that signs of pests, disease, or water stress can be addressed early."
  },
  {
    title: "Smarter irrigation for a changing climate",
    category: "Water management",
    read: "6 min read",
    image: agrilinkImages.plant,
    description: "Changing temperatures and rainfall make it important to adapt irrigation to crop needs and soil moisture. Checking the soil before watering, using efficient systems such as drip irrigation, and reducing evaporation with mulch can help conserve water while supporting steady crop growth."
  },
  {
    title: "Protecting olive trees from common pests",
    category: "Plant health",
    read: "10 min read",
    image: agrilinkImages.olive,
    description: "Regular orchard monitoring helps identify olive pests before they cause widespread damage. Check leaves and fruit, use locally recommended monitoring methods, and combine good orchard sanitation with timely, integrated control measures suited to the pest and growing region."
  }
];
