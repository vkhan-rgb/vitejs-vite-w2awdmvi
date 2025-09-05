import React from 'react';
import { useQuery, useMutation } from '@tanstack/react-query';
import { useLocation } from 'wouter';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useToast } from '@/hooks/use-toast';
import { Key, CheckCircle } from 'lucide-react';
import { apiRequest, queryClient } from '@/lib/queryClient';
import { activateCodeSchema, type ActivateCode } from '@shared/schema';

interface ActivatePageProps {}

export function ActivatePage({}: ActivatePageProps) {
  const [location, setLocation] = useLocation();
  const { toast } = useToast();

  // Check if user is authenticated
  const { data: currentUser, isLoading: userLoading } = useQuery({
    queryKey: ['/api/auth/user'],
  });

  // Redirect if not authenticated
  React.useEffect(() => {
    if (!userLoading && !currentUser) {
      setLocation('/login');
    }
  }, [currentUser, userLoading, setLocation]);

  const activateCodeMutation = useMutation({
    mutationFn: async (data: ActivateCode) => {
      return apiRequest('/api/activation/activate', {
        method: 'POST',
        body: data,
      });
    },
    onSuccess: (data) => {
      queryClient.invalidateQueries({ queryKey: ['/api/auth/user'] });
      queryClient.invalidateQueries({ queryKey: ['/api/analytics'] });
      toast({
        title: 'Success!',
        description: `Your ${data.activationCode.subscriptionPlan} subscription has been activated!`,
      });
      setTimeout(() => {
        setLocation('/dashboard');
      }, 2000);
    },
    onError: (error: any) => {
      toast({
        title: 'Activation Failed',
        description: error.message || 'Failed to activate subscription code',
        variant: 'destructive',
      });
    },
  });

  const form = useForm<ActivateCode>({
    resolver: zodResolver(activateCodeSchema),
    defaultValues: {
      code: '',
    },
  });

  if (userLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!currentUser) {
    return null; // Will redirect in useEffect
  }

  const onSubmit = (data: ActivateCode) => {
    activateCodeMutation.mutate(data);
  };

  return (
    <div className="container mx-auto flex items-center justify-center min-h-screen p-6" data-testid="activate-page">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 p-3 bg-blue-100 dark:bg-blue-900 rounded-full w-fit">
            <Key className="h-6 w-6 text-blue-600 dark:text-blue-300" />
          </div>
          <CardTitle className="text-2xl">Activate Subscription</CardTitle>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Enter your activation code to upgrade your subscription
          </p>
        </CardHeader>
        <CardContent>
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <FormField
                control={form.control}
                name="code"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Activation Code</FormLabel>
                    <FormControl>
                      <Input 
                        placeholder="Enter your activation code" 
                        className="font-mono text-center tracking-wider"
                        {...field} 
                        data-testid="input-activation-code"
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <Button 
                type="submit" 
                className="w-full" 
                disabled={activateCodeMutation.isPending}
                data-testid="button-activate"
              >
                {activateCodeMutation.isPending ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Activating...
                  </>
                ) : (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Activate Subscription
                  </>
                )}
              </Button>
            </form>
          </Form>

          {activateCodeMutation.isSuccess && (
            <div className="mt-6 p-4 bg-green-50 dark:bg-green-900/20 border border-green-200 dark:border-green-800 rounded-lg">
              <div className="flex items-center text-green-800 dark:text-green-200">
                <CheckCircle className="h-5 w-5 mr-2" />
                <div>
                  <p className="font-medium">Subscription Activated!</p>
                  <p className="text-sm">Redirecting to dashboard...</p>
                </div>
              </div>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg">
            <h4 className="font-medium text-blue-900 dark:text-blue-100 mb-2">How to get an activation code:</h4>
            <ol className="text-sm text-blue-800 dark:text-blue-200 space-y-1 list-decimal list-inside">
              <li>Contact our sales team to discuss your needs</li>
              <li>Choose the subscription plan that fits your requirements</li>
              <li>Complete the payment process</li>
              <li>Receive your activation code via email</li>
              <li>Enter the code here to activate your subscription</li>
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}