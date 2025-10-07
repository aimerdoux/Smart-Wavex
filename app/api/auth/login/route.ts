import { NextRequest, NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { verifyMessage } from 'viem';
import jwt from 'jsonwebtoken';

interface LoginRequest {
  type: 'web2' | 'web3' | 'alchemy-jwt';
  email?: string;
  password?: string;
  walletAddress?: string;
  signature?: string;
  message?: string;
  alchemyJwt?: string;
}

interface LoginResponse {
  success: boolean;
  token?: string;
  user?: {
    id: string;
    email?: string;
    walletAddress?: string;
    type: 'web2' | 'web3';
  };
  error?: string;
}

export async function POST(request: NextRequest): Promise<NextResponse<LoginResponse>> {
  try {
    const body: LoginRequest = await request.json();

    switch (body.type) {
      case 'web2':
        return handleWeb2Login(body);
      
      case 'web3':
        return handleWeb3Login(body);
      
      case 'alchemy-jwt':
        return handleAlchemyJwtLogin(body);
      
      default:
        return NextResponse.json(
          { success: false, error: 'Invalid login type' },
          { status: 400 }
        );
    }
  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

async function handleWeb2Login(body: LoginRequest): Promise<NextResponse<LoginResponse>> {
  const { email, password } = body;

  if (!email || !password) {
    return NextResponse.json(
      { success: false, error: 'Email and password required' },
      { status: 400 }
    );
  }

  // TODO: Implement your Web2 authentication logic here
  // This could involve checking against a database, LDAP, etc.
  
  // For demo purposes, we'll create a simple check
  // In production, use proper password hashing (bcrypt, argon2, etc.)
  const isValidUser = await validateWeb2User(email, password);
  
  if (!isValidUser) {
    return NextResponse.json(
      { success: false, error: 'Invalid credentials' },
      { status: 401 }
    );
  }

  const token = jwt.sign(
    { 
      userId: email, // In production, use a proper user ID
      email,
      type: 'web2'
    },
    process.env.JWT_SECRET!,
    { expiresIn: '24h' }
  );

  // Set HTTP-only cookie
  const cookieStore = cookies();
  cookieStore.set('auth-token', token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    maxAge: 86400 // 24 hours
  });

  return NextResponse.json({
    success: true,
    token,
    user: {
      id: email,
      email,
      type: 'web2'
    }
  });
}

async function handleWeb3Login(body: LoginRequest): Promise<NextResponse<LoginResponse>> {
  const { walletAddress, signature, message } = body;

  if (!walletAddress || !signature || !message) {
    return NextResponse.json(
      { success: false, error: 'Wallet address, signature, and message required' },
      { status: 400 }
    );
  }

  try {
    // Verify the signature
    const isValid = await verifyMessage({
      address: walletAddress as `0x${string}`,
      message,
      signature: signature as `0x${string}`
    });

    if (!isValid) {
      return NextResponse.json(
        { success: false, error: 'Invalid signature' },
        { status: 401 }
      );
    }

    // Check if message is recent (prevent replay attacks)
    const messageData = JSON.parse(message);
    const timestamp = messageData.timestamp;
    const now = Date.now();
    const fiveMinutes = 5 * 60 * 1000;

    if (now - timestamp > fiveMinutes) {
      return NextResponse.json(
        { success: false, error: 'Message expired' },
        { status: 401 }
      );
    }

    const token = jwt.sign(
      { 
        userId: walletAddress,
        walletAddress,
        type: 'web3'
      },
      process.env.JWT_SECRET!,
      { expiresIn: '24h' }
    );

    // Set HTTP-only cookie
    const cookieStore = cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 86400 // 24 hours
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: walletAddress,
        walletAddress,
        type: 'web3'
      }
    });

  } catch (error) {
    console.error('Web3 login error:', error);
    return NextResponse.json(
      { success: false, error: 'Signature verification failed' },
      { status: 401 }
    );
  }
}

async function handleAlchemyJwtLogin(body: LoginRequest): Promise<NextResponse<LoginResponse>> {
  const { alchemyJwt } = body;

  if (!alchemyJwt) {
    return NextResponse.json(
      { success: false, error: 'Alchemy JWT required' },
      { status: 400 }
    );
  }

  try {
    // Verify the Alchemy JWT
    // In production, you would verify this against Alchemy's public key
    const decoded = jwt.decode(alchemyJwt) as any;
    
    if (!decoded || !decoded.sub) {
      return NextResponse.json(
        { success: false, error: 'Invalid Alchemy JWT' },
        { status: 401 }
      );
    }

    const walletAddress = decoded.sub;
    const email = decoded.email;

    const token = jwt.sign(
      { 
        userId: walletAddress,
        walletAddress,
        email,
        type: 'web3',
        provider: 'alchemy'
      },
      process.env.JWT_SECRET!,
      { expiresIn: '24h' }
    );

    // Set HTTP-only cookie
    const cookieStore = cookies();
    cookieStore.set('auth-token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 86400 // 24 hours
    });

    return NextResponse.json({
      success: true,
      token,
      user: {
        id: walletAddress,
        email,
        walletAddress,
        type: 'web3'
      }
    });

  } catch (error) {
    console.error('Alchemy JWT login error:', error);
    return NextResponse.json(
      { success: false, error: 'Alchemy JWT verification failed' },
      { status: 401 }
    );
  }
}

async function validateWeb2User(email: string, password: string): Promise<boolean> {
  // TODO: Implement your Web2 user validation logic
  // This could involve:
  // - Database lookup
  // - Password hash verification
  // - LDAP authentication
  // - Third-party authentication service
  
  // For demo purposes, return true
  // In production, implement proper validation
  return true;
}