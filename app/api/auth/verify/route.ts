import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import jwt from 'jsonwebtoken';

interface VerifyResponse {
  success: boolean;
  user?: {
    id: string;
    email?: string;
    walletAddress?: string;
    type: 'web2' | 'web3';
    provider?: string;
  };
  error?: string;
}

export async function GET(request: NextRequest): Promise<NextResponse<VerifyResponse>> {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get('auth-token')?.value;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'No authentication token found' },
        { status: 401 }
      );
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      return NextResponse.json({
        success: true,
        user: {
          id: decoded.userId,
          email: decoded.email,
          walletAddress: decoded.walletAddress,
          type: decoded.type,
          provider: decoded.provider
        }
      });

    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      
      // Clear invalid token
      cookieStore.delete('auth-token');
      
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

  } catch (error) {
    console.error('Verify error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest): Promise<NextResponse<VerifyResponse>> {
  try {
    const body = await request.json();
    const { token } = body;

    if (!token) {
      return NextResponse.json(
        { success: false, error: 'Token required' },
        { status: 400 }
      );
    }

    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET!) as any;
      
      return NextResponse.json({
        success: true,
        user: {
          id: decoded.userId,
          email: decoded.email,
          walletAddress: decoded.walletAddress,
          type: decoded.type,
          provider: decoded.provider
        }
      });

    } catch (jwtError) {
      console.error('JWT verification failed:', jwtError);
      
      return NextResponse.json(
        { success: false, error: 'Invalid or expired token' },
        { status: 401 }
      );
    }

  } catch (error) {
    console.error('Verify error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}