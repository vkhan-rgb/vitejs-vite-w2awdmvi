import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  Home,
  QrCode, 
  BarChart3, 
  Link, 
  CreditCard,
  Settings,
  LogOut,
  Crown,
  Book,
  Shield
} from "lucide-react";
import type { User } from "@shared/schema";

interface SidebarProps {
  user?: User | null;
  qrCodesCount?: number;
}

export default function Sidebar({ user, qrCodesCount = 0 }: SidebarProps) {
  const subscriptionPlan = user?.subscriptionPlan || 'free';
  const remainingCredits = (user?.qrCodeLimit || 10) - (user?.qrCodesUsed || 0);

  return (
    <aside className="hidden lg:flex flex-col w-64 bg-card border-r border-border min-h-screen">
      <div className="p-6">
        <div className="space-y-1">
          <a 
            href="/" 
            className="flex items-center space-x-3 px-3 py-2 rounded-md bg-accent text-accent-foreground font-medium"
            data-testid="link-sidebar-dashboard"
          >
            <Home className="h-4 w-4" />
            <span>Dashboard</span>
          </a>
          <a 
            href="/qr-codes" 
            className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            data-testid="link-sidebar-qr-codes"
          >
            <QrCode className="h-4 w-4" />
            <span>My QR Codes</span>
            {qrCodesCount > 0 && (
              <Badge className="ml-auto bg-primary text-primary-foreground text-xs" data-testid="badge-qr-count">
                {qrCodesCount}
              </Badge>
            )}
          </a>
          <a 
            href="/analytics" 
            className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            data-testid="link-sidebar-analytics"
          >
            <BarChart3 className="h-4 w-4" />
            <span>Analytics</span>
          </a>
          <a 
            href="#" 
            className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
            data-testid="link-sidebar-links"
          >
            <Link className="h-4 w-4" />
            <span>Link Management</span>
          </a>
        </div>
        
        <div className="mt-8 pt-8 border-t border-border">
          <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3">Account</h3>
          <div className="space-y-1">
            {user?.role === 'admin' && (
              <a 
                href="/admin" 
                className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
                data-testid="link-sidebar-admin"
              >
                <Shield className="h-4 w-4" />
                <span>Admin Panel</span>
              </a>
            )}
            <a 
              href="/api-docs" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              data-testid="link-sidebar-api-docs"
            >
              <Book className="h-4 w-4" />
              <span>API Docs</span>
            </a>
            <a 
              href="#" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              data-testid="link-sidebar-subscription"
            >
              <CreditCard className="h-4 w-4" />
              <span>Subscription</span>
            </a>
            <a 
              href="#" 
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors"
              data-testid="link-sidebar-settings"
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </a>
            <button 
              onClick={async () => {
                try {
                  await fetch('/api/auth/logout', { method: 'POST' });
                  window.location.href = '/';
                } catch (error) {
                  console.error('Logout error:', error);
                  window.location.href = '/';
                }
              }}
              className="flex items-center space-x-3 px-3 py-2 rounded-md text-muted-foreground hover:bg-accent hover:text-accent-foreground transition-colors w-full text-left"
              data-testid="button-sidebar-logout"
            >
              <LogOut className="h-4 w-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
        
        {/* Subscription Status */}
        <div className="mt-8 p-4 bg-gradient-to-r from-emerald-50 to-blue-50 dark:from-emerald-950/20 dark:to-blue-950/20 rounded-lg">
          <div className="flex items-center space-x-2 mb-2">
            <Crown className="h-4 w-4 text-yellow-500" />
            <span className="font-semibold text-sm capitalize" data-testid="text-subscription-plan">
              {subscriptionPlan} Plan
            </span>
          </div>
          <p className="text-xs text-muted-foreground mb-3" data-testid="text-subscription-status">
            {remainingCredits} of {user?.qrCodeLimit || 10} QR codes remaining
          </p>
          <Button 
            size="sm" 
            className="w-full text-xs"
            data-testid="button-upgrade-plan"
          >
            Upgrade Plan
          </Button>
        </div>
      </div>
    </aside>
  );
}
