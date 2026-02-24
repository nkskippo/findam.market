import { createClientFromRequest } from 'npm:@base44/sdk@0.8.6';

Deno.serve(async (req) => {
  try {
    const base44 = createClientFromRequest(req);

    // Get all users who want weekly digest
    const allUsers = await base44.asServiceRole.entities.User.list();
    const subscribedUsers = allUsers.filter(user => 
      user.email_preferences?.weekly_digest !== false
    );

    // Get this week's featured ads
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    const allAds = await base44.asServiceRole.entities.Ad.filter({ status: 'active' });
    const recentAds = allAds.filter(ad => new Date(ad.created_date) > weekAgo);
    const featuredAds = allAds.filter(ad => ad.is_featured).slice(0, 5);
    const trendingAds = allAds.sort((a, b) => (b.views || 0) - (a.views || 0)).slice(0, 5);

    // Send email to each subscribed user
    for (const user of subscribedUsers) {
      const emailBody = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #10b981 0%, #059669 100%); padding: 30px; text-align: center;">
            <h1 style="color: white; margin: 0;">FindAm Weekly Digest</h1>
            <p style="color: white; margin: 10px 0 0 0;">Your weekly update from Cameroon's marketplace</p>
          </div>
          
          <div style="padding: 30px; background: #f8f9fa;">
            <h2 style="color: #1e293b;">Hi ${user.full_name || 'there'}! 👋</h2>
            <p style="color: #475569; line-height: 1.6;">Here's what happened this week on FindAm:</p>
            
            <div style="background: white; border-radius: 12px; padding: 20px; margin: 20px 0;">
              <h3 style="color: #1e293b; margin-top: 0;">📊 This Week's Stats</h3>
              <p style="color: #475569; font-size: 24px; font-weight: bold; margin: 10px 0;">
                ${recentAds.length} new ads posted
              </p>
            </div>

            ${featuredAds.length > 0 ? `
              <div style="background: white; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #1e293b; margin-top: 0;">⭐ Featured Ads</h3>
                ${featuredAds.map(ad => `
                  <div style="border-bottom: 1px solid #e2e8f0; padding: 15px 0;">
                    <h4 style="color: #1e293b; margin: 0 0 5px 0;">${ad.title}</h4>
                    <p style="color: #10b981; font-weight: bold; margin: 5px 0;">${ad.price ? new Intl.NumberFormat('fr-CM').format(ad.price) + ' CFA' : 'Contact for price'}</p>
                    <p style="color: #64748b; margin: 5px 0; font-size: 14px;">${ad.city}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            ${trendingAds.length > 0 ? `
              <div style="background: white; border-radius: 12px; padding: 20px; margin: 20px 0;">
                <h3 style="color: #1e293b; margin-top: 0;">🔥 Trending This Week</h3>
                ${trendingAds.map(ad => `
                  <div style="border-bottom: 1px solid #e2e8f0; padding: 15px 0;">
                    <h4 style="color: #1e293b; margin: 0 0 5px 0;">${ad.title}</h4>
                    <p style="color: #10b981; font-weight: bold; margin: 5px 0;">${ad.price ? new Intl.NumberFormat('fr-CM').format(ad.price) + ' CFA' : 'Contact for price'}</p>
                    <p style="color: #64748b; margin: 5px 0; font-size: 14px;">${ad.views || 0} views • ${ad.city}</p>
                  </div>
                `).join('')}
              </div>
            ` : ''}

            <div style="text-align: center; margin: 30px 0;">
              <a href="${Deno.env.get('BASE44_APP_URL') || 'https://your-app.base44.com'}" 
                 style="background: #10b981; color: white; padding: 15px 30px; text-decoration: none; border-radius: 8px; display: inline-block; font-weight: bold;">
                Browse All Ads
              </a>
            </div>

            <div style="text-align: center; margin-top: 30px; padding-top: 20px; border-top: 1px solid #e2e8f0;">
              <p style="color: #94a3b8; font-size: 12px;">
                You're receiving this because you subscribed to weekly updates from FindAm.
                <br/>
                <a href="${Deno.env.get('BASE44_APP_URL') || 'https://your-app.base44.com'}/EditProfile" style="color: #10b981;">Update email preferences</a>
              </p>
            </div>
          </div>
        </div>
      `;

      try {
        await base44.asServiceRole.integrations.Core.SendEmail({
          to: user.email,
          subject: `📬 FindAm Weekly Digest - ${recentAds.length} New Ads This Week`,
          body: emailBody
        });
      } catch (emailError) {
        console.error(`Failed to send email to ${user.email}:`, emailError);
      }
    }

    return Response.json({ 
      success: true, 
      sent: subscribedUsers.length,
      message: `Weekly digest sent to ${subscribedUsers.length} users`
    });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
});