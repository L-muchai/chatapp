// import { useState } from "react";
// import { useNavigate } from "react-router-dom";
// import { Button } from "@/components/ui/button";
// import { Card, CardContent } from "@/components/ui/card";
// import { ArrowLeft, User, Shield } from "lucide-react";
// import { AccountSettings } from "@/components/settings/account-settings";
// import { ProfileSettings } from "@/components/settings/profile-settings";

// export default function SettingsPage() {
//   const navigate = useNavigate();
//   const [activeTab, setActiveTab] = useState<"profile" | "account">("profile");

//   return (
//     <div className="min-h-screen bg-background flex items-center justify-center">
//       <div className="w-full max-w-4xl mx-auto p-6">
//         {/* Header */}
//         <div className="flex items-center gap-3 mb-8">
//           <Button
//             variant="ghost"
//             size="icon"
//             onClick={() => navigate("/")}
//             className="rounded-full"
//             data-testid="button-back"
//           >
//             <ArrowLeft className="w-6 h-6" />
//           </Button>
//           <h1 className="text-2xl font-bold ml-2">Settings</h1>
//         </div>

//         <div className="grid md:grid-cols-[220px_1fr] gap-8">
//           {/* Sidebar Navigation */}
//           <Card className="h-fit shadow-none border-none bg-transparent">
//             <CardContent className="space-y-3 p-0">
//               <Button
//                 variant={activeTab === "profile" ? "default" : "outline"}
//                 className={`w-full flex items-center justify-start px-4 py-3 rounded-lg text-base font-medium transition-colors
//                   ${activeTab === "profile" ? "bg-primary text-primary-foreground" : ""}
//                 `}
//                 onClick={() => setActiveTab("profile")}
//                 data-testid="tab-profile"
//               >
//                 <User className="w-5 h-5 mr-2" />
//                 Profile
//               </Button>
//               <Button
//                 variant={activeTab === "account" ? "default" : "outline"}
//                 className={`w-full flex items-center justify-start px-4 py-3 rounded-lg text-base font-medium transition-colors
//                   ${activeTab === "account" ? "bg-primary text-primary-foreground" : ""}
//                 `}
//                 onClick={() => setActiveTab("account")}
//                 data-testid="tab-account"
//               >
//                 <Shield className="w-5 h-5 mr-2" />
//                 Account & Security
//               </Button>
//             </CardContent>
//           </Card>

//           {/* Content Area */}
//           <div className="min-h-[300px]">
//             {activeTab === "profile" && <ProfileSettings />}
//             {activeTab === "account" && <AccountSettings />}
//           </div>
//         </div>
//       </div>
//     </div>
//   );
// }
