export const metadata = {
  title: "Privacy policy",
  alternates: { canonical: "/privacy" },
};
export default function Privacy() {
  return (
    <article className="policy panel">
      <h1>Privacy policy</h1>
      <p>
        KhelPop stores guest scores, coins, unlocks, achievements, favourites
        and recent games in this browser. Removing site data clears these local
        records.
      </p>
      <h2>Adaptive opponents</h2>
      <p>
        Opponents learn from your recent moves on this device. After a completed
        round your profile keeps up to 24 movement samples per game or floor and
        counts of visits to areas of the hostel. Guests keep this data in the
        browser. Signed-in players keep it in their private account so opponents
        remember them across devices. These patterns stay off the leaderboard.
      </p>
      <h2>Optional Google account</h2>
      <p>
        When available, signing in uses Google and Firebase Authentication.
        Firebase processes your Google identity, including your name and email,
        and stores sign-in state on your device. Your account and guest progress
        are separate.
      </p>
      <p>
        For signed-in games, we store progress and a game session in Firestore
        under your account ID. We process movement inputs to verify your score.
        The public leaderboard shows your first name and best score. Scores may
        stay in a short-lived cache after changes.
      </p>
      <h2>Sharing and site data</h2>
      <p>
        Challenge links include the game and score. WhatsApp opens only when you
        choose to share there. Hosting services may process network details like
        IP addresses to deliver and protect the site. KhelPop sets no
        advertising cookies.
      </p>
      <h2>Your choices</h2>
      <p>
        Sign out to return to guest mode. Cloud data is kept until deletion. For
        access or deletion, contact{" "}
        <a href="mailto:privacy@khelpop.xyz">privacy@khelpop.xyz</a> from your
        account email.
      </p>
    </article>
  );
}
