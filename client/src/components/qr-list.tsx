import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { QRCode } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { isUnauthorizedError } from "@/lib/authUtils";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  QrCode,
  Eye,
  Edit3,
  Download,
  Trash2,
  MoreVertical,
  ExternalLink,
  Copy,
  Loader2,
} from "lucide-react";
import { useTranslation } from 'react-i18next';
import QRForm from "./qr-form";

interface QRListProps {
  qrCodes: QRCode[];
  isLoading: boolean;
}

export default function QRList({ qrCodes, isLoading }: QRListProps) {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [editingQRCode, setEditingQRCode] = useState<QRCode | null>(null);
  const [deletingQRCode, setDeletingQRCode] = useState<QRCode | null>(null);
  const [formOpen, setFormOpen] = useState(false);

  const deleteQRCodeMutation = useMutation({
    mutationFn: async (id: string) => {
      return await apiRequest("DELETE", `/api/qr-codes/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/qr-codes"] });
      queryClient.invalidateQueries({ queryKey: ["/api/analytics"] });
      setDeletingQRCode(null);
      toast({
        title: "QR Code Deleted",
        description: "Your QR code has been deleted successfully.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error as Error)) {
        toast({
          title: "Unauthorized",
          description: "You are logged out. Logging in again...",
          variant: "destructive",
        });
        setTimeout(() => {
          window.location.href = "/login";
        }, 500);
        return;
      }
      toast({
        title: "Failed to Delete QR Code",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
        variant: "destructive",
      });
    },
  });

  const copyToClipboard = async (text: string, type: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast({
        title: `${type} Copied`,
        description: `${type} has been copied to your clipboard.`,
      });
    } catch (err) {
      toast({
        title: "Failed to Copy",
        description: "Could not copy to clipboard. Please try again.",
        variant: "destructive",
      });
    }
  };

  const downloadQRCode = (qrCode: QRCode) => {
    const link = document.createElement("a");
    link.href = qrCode.qrCodeImage;
    link.download = `${qrCode.name.replace(/[^a-z0-9]/gi, '_').toLowerCase()}_qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    
    toast({
      title: "QR Code Downloaded",
      description: "Your QR code image has been downloaded.",
    });
  };

  const handleEdit = (qrCode: QRCode) => {
    setEditingQRCode(qrCode);
    setFormOpen(true);
  };

  const handleFormClose = () => {
    setFormOpen(false);
    setEditingQRCode(null);
  };

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {[...Array(6)].map((_, i) => (
          <Card key={i} className="animate-pulse">
            <CardContent className="p-6">
              <div className="h-4 bg-muted rounded w-3/4 mb-2"></div>
              <div className="h-3 bg-muted rounded w-1/2 mb-4"></div>
              <div className="h-32 bg-muted rounded mb-4"></div>
              <div className="flex gap-2">
                <div className="h-8 bg-muted rounded flex-1"></div>
                <div className="h-8 bg-muted rounded w-8"></div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    );
  }

  if (qrCodes.length === 0) {
    return (
      <div className="text-center py-12">
        <QrCode className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
        <h3 className="text-lg font-semibold text-foreground mb-2">No QR Codes Yet</h3>
        <p className="text-muted-foreground mb-6">
          Create your first QR code to get started with QRFlow.
        </p>
        <Button onClick={() => setFormOpen(true)} data-testid="button-create-first-qr">
          Create Your First QR Code
        </Button>
      </div>
    );
  }

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {qrCodes.map((qrCode) => (
          <Card key={qrCode.id} className="shadow-sm hover:shadow-md transition-shadow">
            <CardContent className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-foreground truncate" data-testid={`text-qr-name-${qrCode.id}`}>
                    {qrCode.name}
                  </h3>
                  <p className="text-sm text-muted-foreground truncate" data-testid={`text-destination-${qrCode.id}`}>
                    {qrCode.destinationUrl}
                  </p>
                </div>
                <div className="flex items-center gap-2 ml-2">
                  <Badge variant={qrCode.isActive ? "default" : "secondary"} data-testid={`badge-status-${qrCode.id}`}>
                    {qrCode.isActive ? "Active" : "Inactive"}
                  </Badge>
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button variant="ghost" size="sm" data-testid={`button-actions-${qrCode.id}`}>
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onClick={() => handleEdit(qrCode)}
                        data-testid={`button-edit-${qrCode.id}`}
                      >
                        <Edit3 className="h-4 w-4 mr-2" />
                        Edit
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => downloadQRCode(qrCode)}
                        data-testid={`button-download-${qrCode.id}`}
                      >
                        <Download className="h-4 w-4 mr-2" />
                        Download
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={() => setDeletingQRCode(qrCode)}
                        className="text-destructive"
                        data-testid={`button-delete-${qrCode.id}`}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>

              {/* QR Code Image */}
              <div className="bg-white p-4 rounded-lg border mb-4 flex justify-center">
                <img 
                  src={qrCode.qrCodeImage} 
                  alt={`QR Code for ${qrCode.name}`}
                  className="w-32 h-32"
                  data-testid={`img-qr-${qrCode.id}`}
                />
              </div>

              {/* Stats */}
              <div className="flex items-center justify-between text-sm text-muted-foreground mb-4">
                <div className="flex items-center gap-1">
                  <Eye className="h-4 w-4" />
                  <span data-testid={`text-scans-${qrCode.id}`}>{qrCode.scanCount || 0} scans</span>
                </div>
                <div data-testid={`text-created-${qrCode.id}`}>
                  {qrCode.createdAt ? new Date(qrCode.createdAt).toLocaleDateString() : 'N/A'}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="flex-1"
                  onClick={() => copyToClipboard(qrCode.redirectUrl, "QR Link")}
                  data-testid={`button-copy-link-${qrCode.id}`}
                >
                  <Copy className="h-4 w-4 mr-2" />
                  Copy Link
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => window.open(qrCode.destinationUrl, '_blank')}
                  data-testid={`button-visit-${qrCode.id}`}
                >
                  <ExternalLink className="h-4 w-4" />
                </Button>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Edit QR Code Dialog */}
      <QRForm
        open={formOpen}
        onOpenChange={handleFormClose}
        editingQRCode={editingQRCode}
      />

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deletingQRCode} onOpenChange={() => setDeletingQRCode(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete QR Code</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete "{deletingQRCode?.name}"? This action cannot be undone.
              All scans and analytics for this QR code will be permanently lost.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deletingQRCode && deleteQRCodeMutation.mutate(deletingQRCode.id)}
              disabled={deleteQRCodeMutation.isPending}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteQRCodeMutation.isPending ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                'Delete QR Code'
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}