import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { firstName, lastName, email, event, company, jobTitle } = body;

    if (!firstName || !lastName || !email || !event) {
      return NextResponse.json(
        { error: 'First name, last name, email, and event selection are required' },
        { status: 400 }
      );
    }

    // In production, save to database
    console.log('Registration:', { firstName, lastName, email, event, company, jobTitle });

    return NextResponse.json({ success: true, message: 'Registration successful' });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}