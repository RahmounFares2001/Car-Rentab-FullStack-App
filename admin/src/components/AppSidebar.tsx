import { Home, Calendar, Car, Users, LogOut } from "lucide-react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import axios from "axios";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

const items = [
  { title: "Dashboard", url: "/adminDashboard", icon: Home },
  { title: "Réservations", url: "/adminDashboard/reservations", icon: Calendar },
  { title: "Prolongations", url: "/adminDashboard/prolongation", icon: Calendar },
  { title: "Véhicules", url: "/adminDashboard/vehicles", icon: Car },
  { title: "Clients", url: "/adminDashboard/clients", icon: Users },
  { title: "Déconnexion", url: "/", icon: LogOut, isLogout: true },
];

export function AppSidebar() {
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await axios.post(`${import.meta.env.VITE_API_BASE}/api/auth/logout`, {}, { withCredentials: true });
      navigate("/login"); 
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  return (
    <Sidebar className="border-r bg-card">
      <SidebarContent className="bg-card">
        <SidebarGroup>
          <SidebarGroupLabel className="text-foreground/70 font-semibold text-xs uppercase tracking-wider py-8">
            Menu Principal
          </SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu className="flex flex-col gap-5">
              {items.map((item) => {
                const isActive = location.pathname === item.url;

                return (
                  <SidebarMenuItem key={item.title}>
                    <SidebarMenuButton asChild>
                      {item.isLogout ? (
                        <button
                          onClick={handleLogout}
                          className="flex items-center gap-3 px-3 py-5 rounded-lg transition-colors font-medium text-foreground hover:bg-accent hover:text-accent-foreground
                                "
                        >
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </button>
                      ) : (
                        <NavLink
                          to={item.url}
                          className={`flex items-center gap-3 px-3 py-5 rounded-lg transition-colors font-medium ${
                            isActive
                              ? "bg-gray-200 text-primary-foreground shadow-sm"
                              : "text-foreground hover:bg-accent hover:text-accent-foreground"
                          }`}
                        >
                          <item.icon className="h-4 w-4" />
                          <span>{item.title}</span>
                        </NavLink>
                      )}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}
