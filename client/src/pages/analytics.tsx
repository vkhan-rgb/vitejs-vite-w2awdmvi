import { useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import type { User, QRCode } from "@shared/schema";
import Navigation from "@/components/navigation";
import Sidebar from "@/components/sidebar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell
} from "recharts";
import { 
  TrendingUp, 
  QrCode, 
  MousePointer, 
  Coins,
  Calendar,
  Users
} from "lucide-react";
import { useTranslation } from 'react-i18next';

export default function Analytics() {
  const { t } = useTranslation();
  const { user, isAuthenticated, isLoading } = useAuth();

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      window.location.href = "/login";
      return;
    }
  }, [isAuthenticated, isLoading]);

  // Fetch user's QR codes
  const { data: qrCodes = [], isLoading: qrCodesLoading } = useQuery<QRCode[]>({
    queryKey: ["/api/qr-codes"],
    enabled: isAuthenticated,
    retry: false,
  });

  // Fetch analytics
  const { data: analytics, isLoading: analyticsLoading } = useQuery<{
    totalQRCodes: number;
    totalScans: number;
    remainingCredits: number;
  }>({
    queryKey: ["/api/analytics"],
    enabled: isAuthenticated,
    retry: false,
  });

  useEffect(() => {
    document.title = `${t('analytics.title')} - QRFlow`;
  }, [t]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
        <p className="mt-2">{t('common.loading')}</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    return null;
  }

  const typedUser = user as User;

  // Sample data for charts
  const scanData = qrCodes.map(qr => ({
    name: qr.name.length > 15 ? qr.name.substring(0, 15) + '...' : qr.name,
    scans: qr.scanCount || 0
  }));

  const statusData = [
    { name: 'Active', value: qrCodes.filter(qr => qr.isActive).length, color: '#22c55e' },
    { name: 'Inactive', value: qrCodes.filter(qr => !qr.isActive).length, color: '#ef4444' }
  ];

  return (
    <div className="min-h-screen bg-background">
      <Navigation user={typedUser} remainingCredits={analytics?.remainingCredits} />
      
      <div className="flex">
        <Sidebar />
        
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div>
              <h1 className="text-3xl font-bold text-foreground">{t('analytics.title')}</h1>
              <p className="text-muted-foreground mt-2">
                {t('analytics.trackPerformance')}
              </p>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card data-testid="card-total-qr-codes">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.stats.totalQrCodes')}</CardTitle>
                  <QrCode className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-qr-codes">
                    {analytics?.totalQRCodes || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {analytics?.remainingCredits || 0} remaining
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-total-scans">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">{t('dashboard.stats.totalScans')}</CardTitle>
                  <MousePointer className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-total-scans">
                    {analytics?.totalScans || 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    All time scans
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-avg-scans">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg. Scans per QR</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-avg-scans">
                    {qrCodes.length > 0 ? Math.round((analytics?.totalScans || 0) / qrCodes.length) : 0}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Average performance
                  </p>
                </CardContent>
              </Card>

              <Card data-testid="card-active-qr-codes">
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Active QR Codes</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold" data-testid="text-active-qr-codes">
                    {qrCodes.filter(qr => qr.isActive).length}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Currently active
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Charts */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Scans per QR Code */}
              <Card data-testid="card-scans-chart">
                <CardHeader>
                  <CardTitle>Scans per QR Code</CardTitle>
                </CardHeader>
                <CardContent>
                  {scanData.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={scanData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="scans" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      No QR codes to display
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* QR Code Status */}
              <Card data-testid="card-status-chart">
                <CardHeader>
                  <CardTitle>QR Code Status</CardTitle>
                </CardHeader>
                <CardContent>
                  {qrCodes.length > 0 ? (
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={statusData}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {statusData.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={entry.color} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  ) : (
                    <div className="h-[300px] flex items-center justify-center text-muted-foreground">
                      No QR codes to display
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Recent Activity */}
            <Card data-testid="card-recent-activity">
              <CardHeader>
                <CardTitle>Recent QR Codes</CardTitle>
              </CardHeader>
              <CardContent>
                {qrCodes.length > 0 ? (
                  <div className="space-y-4">
                    {qrCodes.slice(0, 5).map((qr) => (
                      <div key={qr.id} className="flex items-center justify-between p-4 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <QrCode className="h-8 w-8 text-primary" />
                          <div>
                            <p className="font-medium" data-testid={`text-qr-name-${qr.id}`}>{qr.name}</p>
                            <p className="text-sm text-muted-foreground">{qr.destinationUrl}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium" data-testid={`text-qr-scans-${qr.id}`}>
                            {qr.scanCount || 0} scans
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {qr.isActive ? 'Active' : 'Inactive'}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <QrCode className="h-12 w-12 mx-auto mb-4 opacity-50" />
                    <p>No QR codes yet</p>
                    <p className="text-sm">Create your first QR code to see analytics</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  );
}