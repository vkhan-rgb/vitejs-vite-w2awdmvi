import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import type { User, QRCode } from "@shared/schema";
import Navigation from "@/components/navigation";
import Sidebar from "@/components/sidebar";
import QRForm from "@/components/qr-form";
import QRList from "@/components/qr-list";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  Plus, 
  Search,
  Filter
} from "lucide-react";
import { useTranslation } from 'react-i18next';

export default function QRCodes() {
  const { t } = useTranslation();
  const { user, isAuthenticated, isLoading } = useAuth();
  const [qrFormOpen, setQrFormOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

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
  const { data: analytics } = useQuery<{
    totalQRCodes: number;
    totalScans: number;
    remainingCredits: number;
  }>({
    queryKey: ["/api/analytics"],
    enabled: isAuthenticated,
    retry: false,
  });

  useEffect(() => {
    document.title = `${t('nav.qrCodes')} - QRFlow`;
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

  // Filter QR codes based on search and status
  const filteredQRCodes = qrCodes.filter(qr => {
    const matchesSearch = qr.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         qr.destinationUrl.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || 
                         (statusFilter === "active" && qr.isActive) ||
                         (statusFilter === "inactive" && !qr.isActive);
    
    return matchesSearch && matchesStatus;
  });

  return (
    <div className="min-h-screen bg-background">
      <Navigation user={typedUser} remainingCredits={analytics?.remainingCredits} />
      
      <div className="flex">
        <Sidebar />
        
        <main className="flex-1 p-6">
          <div className="max-w-7xl mx-auto space-y-6">
            {/* Header */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h1 className="text-3xl font-bold text-foreground">{t('nav.qrCodes')}</h1>
                <p className="text-muted-foreground mt-2">
                  {t('qr.manageAllInOnePlace')}
                </p>
              </div>
              
              <Button 
                onClick={() => setQrFormOpen(true)}
                className="flex items-center space-x-2"
                data-testid="button-create-qr"
              >
                <Plus className="h-4 w-4" />
                <span>{t('qr.create')}</span>
              </Button>
            </div>

            {/* Search and Filter */}
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t('qr.search')}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                  data-testid="input-search-qr"
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <Filter className="h-4 w-4 text-muted-foreground" />
                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger className="w-32" data-testid="select-status-filter">
                    <SelectValue placeholder={t('qr.status')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('qr.all')}</SelectItem>
                    <SelectItem value="active">{t('qr.active')}</SelectItem>
                    <SelectItem value="inactive">{t('qr.inactive')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* QR Codes List */}
            <div className="bg-card rounded-lg border">
              {qrCodesLoading ? (
                <div className="p-8 text-center">
                  <div className="animate-spin w-8 h-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
                  <p className="text-muted-foreground">{t('common.loading')}</p>
                </div>
              ) : filteredQRCodes.length > 0 ? (
                <div className="p-6">
                  <div className="mb-4 flex justify-between items-center">
                    <p className="text-sm text-muted-foreground" data-testid="text-results-count">
                      {t('qr.showingResults', { showing: filteredQRCodes.length, total: qrCodes.length })}
                    </p>
                  </div>
                  <QRList qrCodes={filteredQRCodes} isLoading={qrCodesLoading} />
                </div>
              ) : qrCodes.length === 0 ? (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Plus className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">{t('qr.noCodesYet')}</h3>
                  <p className="text-muted-foreground mb-4">
                    {t('qr.createFirst')}
                  </p>
                  <Button 
                    onClick={() => setQrFormOpen(true)}
                    data-testid="button-create-first-qr"
                  >
                    {t('qr.create')}
                  </Button>
                </div>
              ) : (
                <div className="p-8 text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
                    <Search className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium mb-2">{t('qr.noResults')}</h3>
                  <p className="text-muted-foreground mb-4">
                    {t('qr.tryAdjustingFilters')}
                  </p>
                  <Button 
                    variant="outline"
                    onClick={() => {
                      setSearchTerm("");
                      setStatusFilter("all");
                    }}
                    data-testid="button-clear-filters"
                  >
                    {t('qr.clearFilters')}
                  </Button>
                </div>
              )}
            </div>
          </div>
        </main>
      </div>

      {/* QR Form Modal */}
      <QRForm
        open={qrFormOpen}
        onOpenChange={setQrFormOpen}
      />
    </div>
  );
}