import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, subject, message } = body;

    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Name, email, and message are required' },
        { status: 400 }
      );
    }

    // In production, this would send an email or save to database
    console.log('Contact form submission:', { name, email, subject, message });

    return NextResponse.json({ success: true, message: 'Message sent successfully' });
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}