import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verify } from 'jsonwebtoken';

interface UserProfile {
  id: string;
  email?: string;
  walletAddress?: string;
  smartAccountAddress?: string;
  displayName?: string;
  avatar?: string;
  preferences: {
    defaultChain: string;
    gasPreference: 'fast' | 'standard' | 'slow';
    notifications: {
      transactions: boolean;
      security: boolean;
      marketing: boolean;
    };
    privacy: {
      showBalance: boolean;
      showTransactions: boolean;
    };
  };
  metadata: {
    createdAt: string;
    lastLogin: string;
    loginCount: number;
    authMethod: 'web2' | 'web3' | 'alchemy';
  };
}

interface UpdateProfileRequest {
  displayName?: string;
  avatar?: string;
  preferences?: Partial<UserProfile['preferences']>;
}

interface ProfileResponse {
  success: boolean;
  data?: UserProfile;
  error?: string;
}

// Get user profile
export async function GET(request: NextRequest): Promise<NextResponse<ProfileResponse>> {
  try {
    // Verify authentication
    const authResult = await verifyAuthentication(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: 401 }
      );
    }

    const userId = authResult.userId!;

    // Fetch user profile from database
    const userProfile = await getUserProfile(userId);
    
    if (!userProfile) {
      return NextResponse.json(
        { success: false, error: 'User profile not found' },
        { status: 404 }
      );
    }

    // Remove sensitive information before sending
    const sanitizedProfile = sanitizeProfile(userProfile);

    return NextResponse.json({
      success: true,
      data: sanitizedProfile
    });

  } catch (error) {
    console.error('Get profile error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch user profile' },
      { status: 500 }
    );
  }
}

// Update user profile
export async function PUT(request: NextRequest): Promise<NextResponse<ProfileResponse>> {
  try {
    // Verify authentication
    const authResult = await verifyAuthentication(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: 401 }
      );
    }

    const userId = authResult.userId!;
    const updateData: UpdateProfileRequest = await request.json();

    // Validate update data
    const validationResult = validateUpdateData(updateData);
    if (!validationResult.valid) {
      return NextResponse.json(
        { success: false, error: validationResult.error },
        { status: 400 }
      );
    }

    // Update user profile
    const updatedProfile = await updateUserProfile(userId, updateData);
    
    if (!updatedProfile) {
      return NextResponse.json(
        { success: false, error: 'Failed to update profile' },
        { status: 500 }
      );
    }

    // Remove sensitive information before sending
    const sanitizedProfile = sanitizeProfile(updatedProfile);

    return NextResponse.json({
      success: true,
      data: sanitizedProfile
    });

  } catch (error) {
    console.error('Update profile error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to update user profile' },
      { status: 500 }
    );
  }
}

// Delete user profile
export async function DELETE(request: NextRequest): Promise<NextResponse> {
  try {
    // Verify authentication
    const authResult = await verifyAuthentication(request);
    if (!authResult.success) {
      return NextResponse.json(
        { success: false, error: authResult.error },
        { status: 401 }
      );
    }

    const userId = authResult.userId!;

    // Soft delete user profile (mark as deleted but keep data for recovery)
    const deleted = await deleteUserProfile(userId);
    
    if (!deleted) {
      return NextResponse.json(
        { success: false, error: 'Failed to delete profile' },
        { status: 500 }
      );
    }

    // Clear authentication cookies
    const response = NextResponse.json({
      success: true,
      data: { deleted: true }
    });

    response.cookies.set('auth-token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 0
    });

    return response;

  } catch (error) {
    console.error('Delete profile error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to delete user profile' },
      { status: 500 }
    );
  }
}

async function verifyAuthentication(request: NextRequest): Promise<{ success: boolean; userId?: string; error?: string }> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return { success: false, error: 'No authentication token found' };
    }

    const decoded = verify(token, process.env.JWT_SECRET!) as any;
    
    if (!decoded || !decoded.userId) {
      return { success: false, error: 'Invalid authentication token' };
    }

    return { success: true, userId: decoded.userId };

  } catch (error) {
    console.error('Authentication verification failed:', error);
    return { success: false, error: 'Authentication verification failed' };
  }
}

async function getUserProfile(userId: string): Promise<UserProfile | null> {
  try {
    // In a real implementation, this would query your database
    // For now, return a mock profile
    
    const mockProfile: UserProfile = {
      id: userId,
      email: 'user@example.com',
      walletAddress: '0x742d35Cc6634C0532925a3b8D4C9db96C4b4Db45',
      smartAccountAddress: '0x123...abc',
      displayName: 'Smart Wallet User',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=' + userId,
      preferences: {
        defaultChain: 'arbitrum-sepolia',
        gasPreference: 'standard',
        notifications: {
          transactions: true,
          security: true,
          marketing: false
        },
        privacy: {
          showBalance: true,
          showTransactions: true
        }
      },
      metadata: {
        createdAt: new Date().toISOString(),
        lastLogin: new Date().toISOString(),
        loginCount: 1,
        authMethod: 'web3'
      }
    };

    return mockProfile;

  } catch (error) {
    console.error('Failed to fetch user profile:', error);
    return null;
  }
}

async function updateUserProfile(userId: string, updateData: UpdateProfileRequest): Promise<UserProfile | null> {
  try {
    // In a real implementation, this would update the database
    // For now, return a mock updated profile
    
    const currentProfile = await getUserProfile(userId);
    if (!currentProfile) {
      return null;
    }

    const updatedProfile: UserProfile = {
      ...currentProfile,
      ...updateData,
      preferences: {
        ...currentProfile.preferences,
        ...updateData.preferences
      },
      metadata: {
        ...currentProfile.metadata,
        lastLogin: new Date().toISOString()
      }
    };

    return updatedProfile;

  } catch (error) {
    console.error('Failed to update user profile:', error);
    return null;
  }
}

async function deleteUserProfile(userId: string): Promise<boolean> {
  try {
    // In a real implementation, this would soft delete the user from the database
    // For now, just return true
    
    console.log(`Soft deleting user profile: ${userId}`);
    return true;

  } catch (error) {
    console.error('Failed to delete user profile:', error);
    return false;
  }
}

function validateUpdateData(updateData: UpdateProfileRequest): { valid: boolean; error?: string } {
  // Validate display name
  if (updateData.displayName !== undefined) {
    if (typeof updateData.displayName !== 'string' || updateData.displayName.length > 100) {
      return { valid: false, error: 'Display name must be a string with max 100 characters' };
    }
  }

  // Validate avatar URL
  if (updateData.avatar !== undefined) {
    if (typeof updateData.avatar !== 'string') {
      return { valid: false, error: 'Avatar must be a valid URL string' };
    }
    
    try {
      new URL(updateData.avatar);
    } catch (error) {
      return { valid: false, error: 'Avatar must be a valid URL' };
    }
  }

  // Validate preferences
  if (updateData.preferences) {
    const { preferences } = updateData;
    
    if (preferences.defaultChain && typeof preferences.defaultChain !== 'string') {
      return { valid: false, error: 'Default chain must be a string' };
    }
    
    if (preferences.gasPreference && !['fast', 'standard', 'slow'].includes(preferences.gasPreference)) {
      return { valid: false, error: 'Gas preference must be fast, standard, or slow' };
    }
    
    if (preferences.notifications) {
      const { notifications } = preferences;
      if (
        (notifications.transactions !== undefined && typeof notifications.transactions !== 'boolean') ||
        (notifications.security !== undefined && typeof notifications.security !== 'boolean') ||
        (notifications.marketing !== undefined && typeof notifications.marketing !== 'boolean')
      ) {
        return { valid: false, error: 'Notification preferences must be boolean values' };
      }
    }
    
    if (preferences.privacy) {
      const { privacy } = preferences;
      if (
        (privacy.showBalance !== undefined && typeof privacy.showBalance !== 'boolean') ||
        (privacy.showTransactions !== undefined && typeof privacy.showTransactions !== 'boolean')
      ) {
        return { valid: false, error: 'Privacy preferences must be boolean values' };
      }
    }
  }

  return { valid: true };
}

function sanitizeProfile(profile: UserProfile): UserProfile {
  // Remove or mask sensitive information
  return {
    ...profile,
    // Keep all fields as they are for now, but in production you might want to
    // remove or mask certain sensitive fields based on user permissions
  };
}