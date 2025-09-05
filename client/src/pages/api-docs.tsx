import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Code, Copy, Book, Shield, Key, Users, QrCode } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

const API_BASE = window.location.origin;

export function ApiDocsPage() {
  const { toast } = useToast();

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: 'Copied!',
      description: 'Code snippet copied to clipboard',
    });
  };

  const endpoints = [
    {
      category: 'Authentication',
      icon: Shield,
      endpoints: [
        {
          method: 'POST',
          path: '/api/auth/register',
          description: 'Register a new user account',
          body: {
            email: 'user@example.com',
            password: 'securepassword123',
            firstName: 'John',
            lastName: 'Doe'
          },
          response: {
            user: {
              id: 'user_123',
              email: 'user@example.com',
              firstName: 'John',
              lastName: 'Doe',
              role: 'user',
              subscriptionPlan: 'free',
              qrCodeLimit: 10
            }
          }
        },
        {
          method: 'POST',
          path: '/api/auth/login',
          description: 'Login with email and password',
          body: {
            email: 'user@example.com',
            password: 'securepassword123'
          },
          response: {
            user: {
              id: 'user_123',
              email: 'user@example.com',
              firstName: 'John',
              lastName: 'Doe'
            }
          }
        },
        {
          method: 'POST',
          path: '/api/auth/logout',
          description: 'Logout current user',
          authRequired: true,
          response: {
            message: 'Logged out successfully'
          }
        },
        {
          method: 'GET',
          path: '/api/auth/user',
          description: 'Get current user information',
          authRequired: true,
          response: {
            id: 'user_123',
            email: 'user@example.com',
            firstName: 'John',
            lastName: 'Doe',
            role: 'user',
            subscriptionPlan: 'free',
            qrCodeLimit: 10
          }
        }
      ]
    },
    {
      category: 'QR Codes',
      icon: QrCode,
      endpoints: [
        {
          method: 'POST',
          path: '/api/qr-codes',
          description: 'Create a new QR code',
          authRequired: true,
          body: {
            name: 'My Website',
            destinationUrl: 'https://example.com'
          },
          response: {
            id: 'qr_123',
            name: 'My Website',
            destinationUrl: 'https://example.com',
            shortCode: 'abc123xy',
            redirectUrl: 'https://yourapp.com/r/abc123xy',
            qrCodeImage: 'data:image/png;base64,...',
            scanCount: 0,
            isActive: true
          }
        },
        {
          method: 'GET',
          path: '/api/qr-codes',
          description: 'Get all QR codes for authenticated user',
          authRequired: true,
          response: [
            {
              id: 'qr_123',
              name: 'My Website',
              destinationUrl: 'https://example.com',
              shortCode: 'abc123xy',
              scanCount: 42,
              isActive: true
            }
          ]
        },
        {
          method: 'GET',
          path: '/api/qr-codes/:id',
          description: 'Get specific QR code details',
          authRequired: true,
          response: {
            id: 'qr_123',
            name: 'My Website',
            destinationUrl: 'https://example.com',
            shortCode: 'abc123xy',
            redirectUrl: 'https://yourapp.com/r/abc123xy',
            qrCodeImage: 'data:image/png;base64,...',
            scanCount: 42,
            isActive: true
          }
        },
        {
          method: 'PUT',
          path: '/api/qr-codes/:id',
          description: 'Update QR code (destination URL can be changed without regenerating)',
          authRequired: true,
          body: {
            name: 'Updated Name',
            destinationUrl: 'https://newdestination.com'
          },
          response: {
            id: 'qr_123',
            name: 'Updated Name',
            destinationUrl: 'https://newdestination.com',
            shortCode: 'abc123xy',
            scanCount: 42,
            isActive: true
          }
        },
        {
          method: 'DELETE',
          path: '/api/qr-codes/:id',
          description: 'Delete QR code',
          authRequired: true,
          response: {
            message: 'QR code deleted successfully'
          }
        }
      ]
    },
    {
      category: 'Analytics',
      icon: Code,
      endpoints: [
        {
          method: 'GET',
          path: '/api/analytics',
          description: 'Get user analytics and statistics',
          authRequired: true,
          response: {
            totalQRCodes: 5,
            totalScans: 142,
            remainingCredits: 5
          }
        }
      ]
    },
    {
      category: 'Admin - User Management',
      icon: Users,
      endpoints: [
        {
          method: 'GET',
          path: '/api/admin/users',
          description: 'Get all users (admin only)',
          adminRequired: true,
          response: [
            {
              id: 'user_123',
              email: 'user@example.com',
              firstName: 'John',
              lastName: 'Doe',
              role: 'user',
              subscriptionPlan: 'free',
              subscriptionStatus: 'active',
              qrCodeLimit: 10,
              qrCodesUsed: 3,
              isActive: true
            }
          ]
        },
        {
          method: 'PUT',
          path: '/api/admin/users/:id/role',
          description: 'Update user role (admin only)',
          adminRequired: true,
          body: {
            role: 'admin'
          },
          response: {
            id: 'user_123',
            email: 'user@example.com',
            role: 'admin'
          }
        },
        {
          method: 'PUT',
          path: '/api/admin/users/:id/deactivate',
          description: 'Deactivate user account (admin only)',
          adminRequired: true,
          response: {
            id: 'user_123',
            email: 'user@example.com',
            isActive: false
          }
        }
      ]
    },
    {
      category: 'Admin - Activation Codes',
      icon: Key,
      endpoints: [
        {
          method: 'POST',
          path: '/api/admin/activation-codes',
          description: 'Create activation code for subscription (admin only)',
          adminRequired: true,
          body: {
            email: 'customer@example.com',
            subscriptionPlan: 'pro',
            qrCodeLimit: 1000,
            durationDays: 365
          },
          response: {
            id: 'code_123',
            code: 'ABCD1234EFGH5678',
            email: 'customer@example.com',
            subscriptionPlan: 'pro',
            qrCodeLimit: 1000,
            durationDays: 365,
            isUsed: false,
            expiresAt: '2025-12-31T23:59:59.000Z'
          }
        },
        {
          method: 'GET',
          path: '/api/admin/activation-codes',
          description: 'Get all activation codes (admin only)',
          adminRequired: true,
          response: [
            {
              id: 'code_123',
              code: 'ABCD1234EFGH5678',
              email: 'customer@example.com',
              subscriptionPlan: 'pro',
              qrCodeLimit: 1000,
              isUsed: false,
              usedBy: null,
              expiresAt: '2025-12-31T23:59:59.000Z'
            }
          ]
        }
      ]
    },
    {
      category: 'User - Activation',
      icon: Key,
      endpoints: [
        {
          method: 'POST',
          path: '/api/activation/activate',
          description: 'Activate subscription with activation code',
          authRequired: true,
          body: {
            code: 'ABCD1234EFGH5678'
          },
          response: {
            message: 'Subscription activated successfully',
            user: {
              id: 'user_123',
              subscriptionPlan: 'pro',
              subscriptionStatus: 'active',
              qrCodeLimit: 1000
            },
            activationCode: {
              subscriptionPlan: 'pro',
              qrCodeLimit: 1000,
              durationDays: 365
            }
          }
        }
      ]
    }
  ];

  const generateCurl = (endpoint: any) => {
    const headers = ["'Content-Type: application/json'"];
    
    if (endpoint.authRequired || endpoint.adminRequired) {
      headers.push("'Cookie: connect.sid=your_session_cookie_here'");
    }

    let curl = `curl -X ${endpoint.method} '${API_BASE}${endpoint.path}' \\`;
    
    headers.forEach(header => {
      curl += `\n  -H ${header} \\`;
    });

    if (endpoint.body) {
      curl += `\n  -d '${JSON.stringify(endpoint.body, null, 2)}'`;
    } else {
      curl = curl.slice(0, -2); // Remove trailing backslash
    }

    return curl;
  };

  return (
    <div className="container mx-auto p-6" data-testid="api-docs-page">
      <div className="mb-8">
        <div className="flex items-center gap-2 mb-2">
          <Book className="h-6 w-6 text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">API Documentation</h1>
        </div>
        <p className="text-gray-600 dark:text-gray-300">Complete reference for QRFlow REST API with cURL examples</p>
      </div>

      <div className="mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Base URL</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between bg-gray-100 dark:bg-gray-800 p-3 rounded-md">
              <code className="text-sm">{API_BASE}</code>
              <Button size="sm" variant="outline" onClick={() => copyToClipboard(API_BASE)}>
                <Copy className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="mb-8">
        <Card>
          <CardHeader>
            <CardTitle>Authentication</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-gray-600 dark:text-gray-400 mb-4">
              This API uses session-based authentication. After logging in, include the session cookie in subsequent requests.
            </p>
            <div className="space-y-2">
              <Badge variant="secondary">🔓 Public - No authentication required</Badge>
              <Badge variant="default">🔒 Auth Required - User must be logged in</Badge>
              <Badge variant="destructive">🛡️ Admin Only - Admin role required</Badge>
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="auth" className="space-y-6">
        <TabsList className="grid w-full grid-cols-6">
          <TabsTrigger value="auth">Auth</TabsTrigger>
          <TabsTrigger value="qr">QR Codes</TabsTrigger>
          <TabsTrigger value="analytics">Analytics</TabsTrigger>
          <TabsTrigger value="admin-users">Admin Users</TabsTrigger>
          <TabsTrigger value="admin-codes">Admin Codes</TabsTrigger>
          <TabsTrigger value="activation">Activation</TabsTrigger>
        </TabsList>

        {endpoints.map((category, categoryIndex) => (
          <TabsContent key={categoryIndex} value={category.category.toLowerCase().replace(' - ', '-').replace(' ', '-')} className="space-y-6">
            <div className="flex items-center gap-2 mb-6">
              <category.icon className="h-6 w-6 text-blue-600" />
              <h2 className="text-2xl font-bold">{category.category}</h2>
            </div>

            {category.endpoints.map((endpoint, endpointIndex) => (
              <Card key={endpointIndex} className="shadow-sm">
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Badge 
                        variant={
                          endpoint.method === 'GET' ? 'default' :
                          endpoint.method === 'POST' ? 'secondary' :
                          endpoint.method === 'PUT' ? 'outline' : 'destructive'
                        }
                        className="font-mono"
                      >
                        {endpoint.method}
                      </Badge>
                      <code className="text-sm bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
                        {endpoint.path}
                      </code>
                      {endpoint.adminRequired && (
                        <Badge variant="destructive" className="text-xs">🛡️ Admin Only</Badge>
                      )}
                      {endpoint.authRequired && !endpoint.adminRequired && (
                        <Badge variant="default" className="text-xs">🔒 Auth Required</Badge>
                      )}
                      {!endpoint.authRequired && !endpoint.adminRequired && (
                        <Badge variant="secondary" className="text-xs">🔓 Public</Badge>
                      )}
                    </div>
                  </div>
                  <CardTitle className="text-lg">{endpoint.description}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Tabs defaultValue="curl" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="curl">cURL</TabsTrigger>
                      <TabsTrigger value="request">Request</TabsTrigger>
                      <TabsTrigger value="response">Response</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="curl" className="mt-4">
                      <div className="relative">
                        <pre className="bg-gray-900 text-green-400 p-4 rounded-lg overflow-x-auto text-sm">
                          <code>{generateCurl(endpoint)}</code>
                        </pre>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="absolute top-2 right-2"
                          onClick={() => copyToClipboard(generateCurl(endpoint))}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="request" className="mt-4">
                      {endpoint.body ? (
                        <div className="relative">
                          <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto text-sm">
                            <code>{JSON.stringify(endpoint.body, null, 2)}</code>
                          </pre>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            className="absolute top-2 right-2"
                            onClick={() => copyToClipboard(JSON.stringify(endpoint.body, null, 2))}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                        </div>
                      ) : (
                        <p className="text-gray-500">No request body required</p>
                      )}
                    </TabsContent>
                    
                    <TabsContent value="response" className="mt-4">
                      <div className="relative">
                        <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg overflow-x-auto text-sm">
                          <code>{JSON.stringify(endpoint.response, null, 2)}</code>
                        </pre>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="absolute top-2 right-2"
                          onClick={() => copyToClipboard(JSON.stringify(endpoint.response, null, 2))}
                        >
                          <Copy className="h-4 w-4" />
                        </Button>
                      </div>
                    </TabsContent>
                  </Tabs>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
        ))}
      </Tabs>

      <div className="mt-12">
        <Card>
          <CardHeader>
            <CardTitle>Error Responses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">Common HTTP Status Codes</h4>
                <ul className="text-sm space-y-1 text-gray-600 dark:text-gray-400">
                  <li><code>200</code> - Success</li>
                  <li><code>201</code> - Created</li>
                  <li><code>400</code> - Bad Request (validation errors)</li>
                  <li><code>401</code> - Unauthorized (login required)</li>
                  <li><code>403</code> - Forbidden (admin access required)</li>
                  <li><code>404</code> - Not Found</li>
                  <li><code>500</code> - Internal Server Error</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-medium mb-2">Error Response Format</h4>
                <pre className="bg-gray-100 dark:bg-gray-800 p-4 rounded-lg text-sm">
                  <code>{JSON.stringify({
                    message: "Error description",
                    errors: [
                      {
                        path: ["fieldName"],
                        message: "Field validation error"
                      }
                    ]
                  }, null, 2)}</code>
                </pre>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}