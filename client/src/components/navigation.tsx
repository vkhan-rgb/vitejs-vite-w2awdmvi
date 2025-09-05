import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { 
  QrCode, 
  Plus, 
  ChevronDown,
  User
} from "lucide-react";
import type { User as UserType } from "@shared/schema";
import { useTranslation } from 'react-i18next';
import LanguageSwitcher from "./LanguageSwitcher";

interface NavigationProps {
  user?: UserType | null;
  remainingCredits?: number;
}

export default function Navigation({ user, remainingCredits = 0 }: NavigationProps) {
  const { t } = useTranslation();
  const displayName = user?.firstName && user?.lastName 
    ? `${user.firstName} ${user.lastName}`
    : user?.firstName || user?.email?.split('@')[0] || 'User';

  return (
    <nav className="bg-card border-b border-border sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                <QrCode className="text-primary-foreground h-4 w-4" />
              </div>
              <span className="text-xl font-bold text-foreground">QRFlow</span>
            </div>
            <div className="hidden md:flex items-center space-x-6">
              <a 
                href="/" 
                className="text-foreground hover:text-primary transition-colors font-medium"
                data-testid="link-dashboard"
              >
                {t('nav.dashboard')}
              </a>
              <a 
                href="/qr-codes" 
                className="text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-qr-codes"
              >
                {t('nav.qrCodes')}
              </a>
              <a 
                href="/analytics" 
                className="text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-analytics"
              >
                {t('nav.analytics')}
              </a>
              <a 
                href="#" 
                className="text-muted-foreground hover:text-primary transition-colors"
                data-testid="link-pricing"
              >
                {t('nav.pricing')}
              </a>
            </div>
          </div>
          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-2">
              <Badge variant="secondary" className="bg-accent text-accent-foreground">
                <div className="w-2 h-2 bg-green-500 rounded-full mr-2"></div>
                <span className="text-sm" data-testid="text-credits-remaining">
                  {remainingCredits} {t('nav.codesLeft')}
                </span>
              </Badge>
            </div>
            <LanguageSwitcher />
            <Button className="shadow-sm" data-testid="button-new-qr-code">
              <Plus className="mr-2 h-4 w-4" />
              {t('nav.newQrCode')}
            </Button>
            <div className="flex items-center space-x-2">
              {user?.profileImageUrl ? (
                <img 
                  src={user.profileImageUrl} 
                  alt="User avatar" 
                  className="w-8 h-8 rounded-full object-cover"
                  data-testid="img-user-avatar"
                />
              ) : (
                <div className="w-8 h-8 bg-muted rounded-full flex items-center justify-center">
                  <User className="h-4 w-4 text-muted-foreground" />
                </div>
              )}
              <span className="hidden md:block text-sm font-medium" data-testid="text-user-name">
                {displayName}
              </span>
              <ChevronDown className="h-3 w-3 text-muted-foreground" />
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
}
