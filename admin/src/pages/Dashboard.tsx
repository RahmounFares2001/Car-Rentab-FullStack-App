import { useMemo } from "react";
import { Car, Users, TrendingUp, DollarSign } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useDashboard } from "@/hooks/apiCalls/useDashboard";

export default function Dashboard() {
  const { stats, loading, error, refetch } = useDashboard();

  const statCards = useMemo(() => {
    if (!stats) return [];

    return [
      {
        title: "Véhicules Total",
        value: stats.totalVehicles.toString(),
        change: `+${Math.floor(stats.totalVehicles * 0.1) || 2} ce mois`,
        icon: Car,
        color: "text-blue-400",
      },
      {
        title: "Clients Actifs",
        value: stats.activeClients.toString(),
        change: `+${Math.floor(stats.activeClients * 0.08) || 12} ce mois`,
        icon: Users,
        color: "text-green-400",
      },
      {
        title: "Locations en Cours",
        value: stats.ongoingRentals.toString(),
        change: `+${Math.floor(stats.ongoingRentals * 0.3) || 3} aujourd'hui`,
        icon: TrendingUp,
        color: "text-yellow-400",
      },
    ];
  }, [stats]);

  return (
    <div className="space-y-6 animate-fade-in pt-10 flex flex-col gap-10">
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Aperçu de votre activité de location de véhicules de luxe
        </p>
      </div>

      {/* Statistiques */}
      {loading && <div className="text-center py-12">Chargement...</div>}
      {error && (
        <div className="text-center py-12 text-destructive">
          Erreur: {error}
          <button onClick={refetch} className="ml-2 underline">
            Réessayer
          </button>
        </div>
      )}
      {!loading && !error && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {statCards.map((stat) => (
            <Card key={stat.title} className="glass-card hover-scale cursor-pointer">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">
                  {stat.title}
                </CardTitle>
                <stat.icon className={`h-4 w-4 ${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-foreground">{stat.value}</div>
                <p className="text-xs text-muted-foreground mt-1">{stat.change}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Section principale */}
      {!loading && !error && stats && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-foreground">Véhicules Populaires</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {stats.popularVehicles.map((vehicle) => (
                <div
                  key={vehicle.nom}
                  className="flex items-center justify-between p-3 bg-accent/50 rounded-lg"
                >
                  <div>
                    <p className="font-medium text-foreground">{vehicle.nom}</p>
                    <p className="text-sm text-muted-foreground">{vehicle.locations} locations</p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-primary">-</p>
                  </div>
                </div>
              ))}
              {stats.popularVehicles.length === 0 && (
                <p className="text-sm text-muted-foreground">Aucun véhicule populaire</p>
              )}
            </CardContent>
          </Card>

          <Card className="glass-card">
            <CardHeader>
              <CardTitle className="text-foreground">Activité Récente</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {stats.recentActivity.map((activity, index) => (
                <div
                  key={index}
                  className="flex items-start gap-3 p-3 bg-accent/30 rounded-lg"
                >
                  <div className="w-2 h-2 bg-primary rounded-full mt-2 flex-shrink-0"></div>
                  <div className="flex-1">
                    <p className="font-medium text-foreground">{activity.action}</p>
                    <p className="text-sm text-muted-foreground">
                      {activity.client} {activity.vehicule !== "-" && `- ${activity.vehicule}`}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{activity.time}</p>
                  </div>
                </div>
              ))}
              {stats.recentActivity.length === 0 && (
                <p className="text-sm text-muted-foreground">Aucune activité récente</p>
              )}
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}