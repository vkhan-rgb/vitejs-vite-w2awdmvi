import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import type { User, QRCode } from "@shared/schema";
import { useToast } from "@/hooks/use-toast";
import Navigation from "@/components/navigation";
import Sidebar from "@/components/sidebar";
import QRForm from "@/components/qr-form";
import QRList from "@/components/qr-list";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { 
  QrCode, 
  TrendingUp, 
  Link, 
  Coins, 
  Plus,
  Shield,
  Key
} from "lucide-react";
import { useTranslation } from 'react-i18next';

export default function Dashboard() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [qrFormOpen, setQrFormOpen] = useState(false);

  // Redirect to home if not authenticated
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: t('auth.unauthorized'),
        description: t('auth.loggedOut'),
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/login";
      }, 500);
      return;
    }
  }, [isAuthenticated, isLoading, toast]);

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
    document.title = `${t('dashboard.title')} - QRFlow`;
  }, [t]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return null; // Will redirect via useEffect
  }

  const typedUser = user as User;
  const userFirstName = typedUser?.firstName || typedUser?.email?.split('@')[0] || 'User';
  const remainingCredits = analytics?.remainingCredits || 0;

  return (
    <div className="min-h-screen bg-background">
      <Navigation user={typedUser} remainingCredits={remainingCredits} />
      
      <div className="flex">
        <Sidebar user={typedUser} qrCodesCount={analytics?.totalQRCodes || 0} />
        
        {/* Main Dashboard Content */}
        <main className="flex-1 p-6 lg:p-8">
          {/* Dashboard Header */}
          <div className="mb-8">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between mb-6">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2" data-testid="text-welcome">
                  Welcome back, {userFirstName}!
                </h1>
                <p className="text-muted-foreground">Manage your dynamic QR codes and track their performance</p>
              </div>
              <div className="mt-4 sm:mt-0">
                <Button 
                  className="shadow-sm" 
                  onClick={() => setQrFormOpen(true)}
                  data-testid="button-create-qr"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Create New QR Code
                </Button>
              </div>
            </div>

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card className="shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total QR Codes</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-total-qr-codes">
                        {analyticsLoading ? "..." : analytics?.totalQRCodes || 0}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-blue-100 dark:bg-blue-900/20 rounded-lg flex items-center justify-center">
                      <QrCode className="text-blue-600 h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Total Scans</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-total-scans">
                        {analyticsLoading ? "..." : analytics?.totalScans || 0}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-green-100 dark:bg-green-900/20 rounded-lg flex items-center justify-center">
                      <TrendingUp className="text-green-600 h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Active Links</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-active-links">
                        {analyticsLoading ? "..." : qrCodes.filter(qr => qr.isActive).length}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-purple-100 dark:bg-purple-900/20 rounded-lg flex items-center justify-center">
                      <Link className="text-purple-600 h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
              
              <Card className="shadow-sm">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">Remaining Credits</p>
                      <p className="text-2xl font-bold text-foreground" data-testid="text-remaining-credits">
                        {analyticsLoading ? "..." : remainingCredits}
                      </p>
                    </div>
                    <div className="w-12 h-12 bg-orange-100 dark:bg-orange-900/20 rounded-lg flex items-center justify-center">
                      <Coins className="text-orange-600 h-6 w-6" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Admin and Activation Controls */}
            <div className="grid gap-4 md:grid-cols-2">
              {typedUser.role === 'admin' && (
                <Card className="shadow-sm border-blue-200 bg-blue-50 dark:bg-blue-950/20 dark:border-blue-800">
                  <CardContent className="p-6">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="text-sm font-medium text-blue-600 dark:text-blue-400">Admin Panel</p>
                        <p className="text-sm text-blue-700 dark:text-blue-300 mt-1">
                          Manage users and activation codes
                        </p>
                      </div>
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => window.location.href = '/admin'}
                        className="border-blue-300 hover:bg-blue-100 dark:hover:bg-blue-900"
                        data-testid="button-admin-panel"
                      >
                        <Shield className="h-4 w-4 mr-2" />
                        Open Admin Panel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <Card className="shadow-sm border-green-200 bg-green-50 dark:bg-green-950/20 dark:border-green-800">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-600 dark:text-green-400">Subscription</p>
                      <p className="text-sm text-green-700 dark:text-green-300 mt-1">
                        Current plan: {typedUser.subscriptionPlan || 'free'}
                      </p>
                    </div>
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => window.location.href = '/activate'}
                      className="border-green-300 hover:bg-green-100 dark:hover:bg-green-900"
                      data-testid="button-activate-subscription"
                    >
                      <Key className="h-4 w-4 mr-2" />
                      Activate Code
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>

          {/* QR Codes Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-2xl font-semibold text-foreground">My QR Codes</h2>
            </div>
            <QRList qrCodes={qrCodes} isLoading={qrCodesLoading} />
          </div>
        </main>
      </div>
      
      {/* QR Form Dialog */}
      <QRForm open={qrFormOpen} onOpenChange={setQrFormOpen} />
    </div>
  );
}