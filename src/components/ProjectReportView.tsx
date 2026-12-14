import { useRef, useState } from 'react';
import { ArrowLeft, Download, Printer } from 'lucide-react';

interface ProjectReportViewProps {
  onBackHome: () => void;
}

const SCREENSHOTS = [
  {
    src: '/src/assets/images/screen_home_landing_1797268893707.jpg',
    caption: 'Figure 6.1: Home page – shows the project title, sports club overview, and navigation to member and admin portals.',
  },
  {
    src: '/src/assets/images/screen_member_login_1797268893950.jpg',
    caption: 'Figure 6.2: Member login page – validates member username and password against the database with Forgot Password support.',
  },
  {
    src: '/src/assets/images/screen_member_register_1797268895000.jpg',
    caption: 'Figure 6.3: Member registration form – collects full name, email, phone, username, and encrypted password.',
  },
  {
    src: '/src/assets/images/screen_admin_login_1797268896291.jpg',
    caption: 'Figure 6.4: Administrator login portal – dedicated authentication screen for club administrators.',
  },
  {
    src: '/src/assets/images/screen_court_booking_1797268896259.jpg',
    caption: 'Figure 6.5: Court booking scheduler – displays sport selection, court choice, live time slot availability, and booking summary.',
  },
  {
    src: '/src/assets/images/screen_admin_dashboard_1797268897386.jpg',
    caption: 'Figure 6.6: Admin console dashboard – shows total registered users, courts, bookings, collected revenue, and booking approvals.',
  },
];

export function ProjectReportView({ onBackHome }: ProjectReportViewProps) {
  const reportContainerRef = useRef<HTMLDivElement>(null);

  const [collegeName, setCollegeName] = useState('[NAME OF THE COLLEGE]');
  const [affiliatedBy, setAffiliatedBy] = useState('[Affiliated to / Approved by: VTU / AICTE]');
  const [collegeAddress, setCollegeAddress] = useState('[COLLEGE ADDRESS]');
  const [studentNames, setStudentNames] = useState('[STUDENT NAME(S)]');
  const [studentUsns, setStudentUsns] = useState('[USN / ROLL NUMBER(S)]');
  const [guideName, setGuideName] = useState('[FACULTY NAME]');
  const [guideDesignation, setGuideDesignation] = useState('[DESIGNATION]');
  const [academicYear, setAcademicYear] = useState('2026 – 2027');
  const [reportDate, setReportDate] = useState('14-12-2026');

  const [isDownloadingWord, setIsDownloadingWord] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  const handleDownloadWord = async () => {
    setIsDownloadingWord(true);
    setDownloadError(null);
    try {
      const response = await fetch('/api/report/docx', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collegeName,
          affiliatedBy,
          collegeAddress,
          studentNames,
          studentUsns,
          guideName,
          guideDesignation,
          academicYear,
          reportDate,
        }),
      });
      if (!response.ok) {
        const errBody = await response.json().catch(() => null);
        throw new Error(errBody?.error || 'Unable to generate Word (.docx) file.');
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'Sports_Club_Badminton_Tennis_Court_Booking_Report.docx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Failed to download Word (.docx) file.');
    } finally {
      setIsDownloadingWord(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#E9EEF4] text-[#122438]">
      {/* Sticky Toolbar */}
      <header className="no-print sticky top-0 z-30 bg-[#0F2942] text-white border-b border-white/10">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex items-center gap-2 text-sm font-semibold text-slate-200 hover:text-white whitespace-nowrap shrink-0 cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to App</span>
            </button>
            <span className="text-sm font-semibold text-emerald-300 truncate">
              Java Micro Project Report — Sports Club Badminton/Tennis Court Booking System
            </span>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleDownloadWord}
              disabled={isDownloadingWord}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-[#0F2942] bg-white hover:bg-slate-100 disabled:opacity-60 rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isDownloadingWord ? 'Generating .docx...' : 'Download Word (.docx)'}</span>
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-[#109E59] hover:bg-[#0C844A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>Print / Save as PDF</span>
            </button>
          </div>
        </div>
        {downloadError && (
          <div className="bg-red-600 text-white text-xs font-medium px-6 py-2 text-center">
            {downloadError}
          </div>
        )}
      </header>

      {/* Quick Customize Details Bar */}
      <section className="no-print max-w-4xl mx-auto px-4 pt-6">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-sm font-bold text-[#0F2942] mb-3">
            Customize Cover &amp; Certificate Details (updates live before printing or downloading)
          </div>
          <div className="grid sm:grid-cols-3 gap-3 text-xs">
            <input
              type="text"
              value={collegeName}
              onChange={(e) => setCollegeName(e.target.value)}
              placeholder="College Name"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={affiliatedBy}
              onChange={(e) => setAffiliatedBy(e.target.value)}
              placeholder="Affiliated / Approved By"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={collegeAddress}
              onChange={(e) => setCollegeAddress(e.target.value)}
              placeholder="College Address"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={studentNames}
              onChange={(e) => setStudentNames(e.target.value)}
              placeholder="Student Name(s)"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={studentUsns}
              onChange={(e) => setStudentUsns(e.target.value)}
              placeholder="USN / Roll Number(s)"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={guideName}
              onChange={(e) => setGuideName(e.target.value)}
              placeholder="Faculty Guide Name"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={guideDesignation}
              onChange={(e) => setGuideDesignation(e.target.value)}
              placeholder="Guide Designation"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={academicYear}
              onChange={(e) => setAcademicYear(e.target.value)}
              placeholder="Academic Year"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
            <input
              type="text"
              value={reportDate}
              onChange={(e) => setReportDate(e.target.value)}
              placeholder="Date"
              className="px-3 py-2 border border-slate-300 rounded-lg"
            />
          </div>
        </div>
      </section>

      {/* Report Pages */}
      <div ref={reportContainerRef} className="report-shell max-w-4xl mx-auto px-4 py-8 space-y-8">
        {/* COVER PAGE */}
        <article className="report-page p-10 md:p-14 min-h-[1040px] flex flex-col justify-between text-center">
          <div className="space-y-3">
            <div className="text-lg font-bold text-[#1e3a5f]">{collegeName}</div>
            <div className="text-sm text-gray-700">{affiliatedBy}</div>
            <div className="text-sm font-medium text-gray-800">{collegeAddress}</div>
          </div>

          <div className="space-y-6 my-8">
            <div className="text-base font-bold tracking-wide uppercase">
              DEPARTMENT OF COMPUTER SCIENCE AND ENGINEERING
            </div>

            <div className="space-y-2 pt-4">
              <div className="text-lg font-bold tracking-[0.2em]">
                JAVA MICRO PROJECT REPORT
              </div>
              <div className="italic text-base">on</div>
              <h1 className="text-2xl font-bold text-[#1e3a5f] uppercase leading-snug pt-2">
                SPORTS CLUB BADMINTON/TENNIS COURT BOOKING SYSTEM
              </h1>
            </div>

            <div className="pt-6 space-y-2">
              <div className="text-sm">Submitted in partial fulfilment of the requirements for the course</div>
              <div className="text-base font-bold uppercase">
                OBJECT ORIENTED PROGRAMMING WITH JAVA
              </div>
            </div>
          </div>

          <div className="space-y-8">
            <div className="grid grid-cols-2 gap-8 text-center pt-4">
              <div className="space-y-2">
                <div className="font-bold text-[#1e3a5f]">Submitted by</div>
                <div className="font-bold">{studentNames}</div>
                <div className="text-sm">{studentUsns}</div>
              </div>
              <div className="space-y-2">
                <div className="font-bold text-[#1e3a5f]">Under the guidance of</div>
                <div className="font-bold">{guideName}</div>
                <div className="text-sm">{guideDesignation}</div>
              </div>
            </div>

            <div className="pt-6 font-bold text-sm">
              Academic Year: {academicYear}
            </div>
          </div>
        </article>

        {/* CERTIFICATE */}
        <ReportSectionPage pageNumber={1} title="CERTIFICATE">
          <p className="text-justify leading-7">
            This is to certify that the micro project entitled{' '}
            <strong>“Sports Club Badminton/Tennis Court Booking System”</strong> is a bonafide work
            carried out by <strong>{studentNames}</strong> ({studentUsns}), in partial fulfilment of
            the requirements for the course <strong>Object Oriented Programming with Java</strong>{' '}
            during the academic year <strong>{academicYear}</strong>.
          </p>
          <p className="text-justify leading-7 mt-4">
            The work has been completed under my guidance and supervision. To the best of my
            knowledge, the work presented in this report has not been submitted elsewhere for the
            award of any degree or diploma.
          </p>

          <div className="mt-16 space-y-6">
            <div>
              <div className="font-bold">Project Guide</div>
              <div className="mt-2 font-semibold">{guideName}</div>
              <div className="text-sm text-gray-600">{guideDesignation}</div>
            </div>
            <div className="pt-6 space-y-1 font-semibold">
              <div>Date: {reportDate}</div>
              <div>Place: {collegeAddress}</div>
            </div>
          </div>
        </ReportSectionPage>

        {/* DECLARATION */}
        <ReportSectionPage pageNumber={2} title="DECLARATION">
          <p className="text-justify leading-7">
            We hereby declare that the micro project entitled{' '}
            <strong>“Sports Club Badminton/Tennis Court Booking System”</strong>, submitted to{' '}
            <strong>{collegeName}</strong>, is an original work carried out by us under the guidance
            of <strong>{guideName}</strong>. This report has not been submitted, either in whole or
            in part, to any other institution for the award of any degree, diploma or certificate.
          </p>

          <table className="w-full border-collapse border border-gray-500 mt-10 text-sm">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-gray-500 p-2.5 text-left">Name of Student</th>
                <th className="border border-gray-500 p-2.5 text-left">USN / Roll Number</th>
                <th className="border border-gray-500 p-2.5 text-left">Signature</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="border border-gray-500 p-2.5">{studentNames}</td>
                <td className="border border-gray-500 p-2.5">{studentUsns}</td>
                <td className="border border-gray-500 p-2.5 h-10" />
              </tr>
            </tbody>
          </table>
        </ReportSectionPage>

        {/* ACKNOWLEDGEMENT */}
        <ReportSectionPage pageNumber={3} title="ACKNOWLEDGEMENT">
          <div className="space-y-4 text-justify leading-7">
            <p>
              We express our sincere gratitude to the Management and Principal of{' '}
              <strong>{collegeName}</strong> for providing the facilities and support required to
              carry out this micro project.
            </p>
            <p>
              We are thankful to the Head of the Department of Computer Science and Engineering for
              the encouragement and guidance provided throughout the work.
            </p>
            <p>
              We express our special thanks to our project guide, <strong>{guideName}</strong>, for
              valuable suggestions, continuous support and helpful feedback during the planning and
              preparation of this project.
            </p>
            <p>
              We also thank all faculty members, classmates and friends who supported us by sharing
              their ideas and helping us understand the project requirements. Finally, we thank our
              parents for their encouragement and support.
            </p>
            <p>
              This project has helped us understand the practical use of Java programming,
              object-oriented concepts, GUI/web interfaces, JDBC database operations and software
              documentation.
            </p>
          </div>
        </ReportSectionPage>

        {/* ABSTRACT */}
        <ReportSectionPage pageNumber={4} title="ABSTRACT">
          <div className="space-y-4 text-justify leading-7">
            <p>
              The <strong>Sports Club Badminton/Tennis Court Booking System</strong> is a Java-based
              application designed to simplify member registration, court availability checking,
              hourly slot reservation, payment recording, and club administration for Badminton and
              Tennis facilities. In a manual process, court reservations are maintained on paper
              registers or disconnected spreadsheets, which leads to scheduling conflicts, double
              bookings, calculation errors, and delays in tracking facility revenue.
            </p>
            <p>
              The proposed system provides an organised digital platform for both club members and
              administrators. Members register with full name, email, phone number, username, and
              encrypted password, then sign in to browse Badminton and Tennis courts with court
              numbers, surface types, hourly prices, and availability status. After selecting a
              court, date, and open time slot, the system processes payment, generates a unique
              Booking ID, and prevents duplicate bookings for the same court, date, and time slot.
            </p>
            <p>
              An administrator logs into a dedicated console to view total registered users, add or
              update or delete courts, approve or reject bookings, manage member accounts, and track
              total collected revenue. The system uses Java Swing and JDBC with MySQL (as well as
              a matching full-stack web portal) to demonstrate object-oriented programming, input
              validation, relational database design, and secure password management.
            </p>
            <p className="pt-2">
              <strong>Keywords:</strong> <em>Sports Club, Court Booking, Badminton, Tennis, Java,
              Swing, JDBC, MySQL, Double-Booking Prevention.</em>
            </p>
          </div>
        </ReportSectionPage>

        {/* TABLE OF CONTENTS */}
        <ReportSectionPage pageNumber={5} title="CONTENTS">
          <ul className="space-y-2.5 text-sm leading-6 pl-2">
            {[
              'CERTIFICATE',
              'DECLARATION',
              'ACKNOWLEDGEMENT',
              'ABSTRACT',
              'CHAPTER 1: INTRODUCTION',
              'CHAPTER 2: PROBLEM STATEMENT AND OBJECTIVES',
              'CHAPTER 3: REQUIREMENTS ANALYSIS',
              'CHAPTER 4: SYSTEM DESIGN',
              'CHAPTER 5: IMPLEMENTATION',
              'CHAPTER 6: TESTING AND RESULTS',
              'CHAPTER 7: CONCLUSION AND FUTURE ENHANCEMENTS',
              'REFERENCES',
              'APPENDIX A: SOURCE CODE',
              'APPENDIX B: USER INSTRUCTIONS',
            ].map((item) => (
              <li key={item} className="font-medium">
                ❖ &nbsp; {item}
              </li>
            ))}
          </ul>
        </ReportSectionPage>

        {/* CHAPTER 1 */}
        <ReportSectionPage pageNumber={6} title="CHAPTER 1 — INTRODUCTION">
          <div className="space-y-4 text-justify leading-7">
            <h3 className="font-bold text-base text-[#1e3a5f]">1.1 Project Overview</h3>
            <p>
              The Sports Club Badminton/Tennis Court Booking System is an application built to
              manage court reservations in a modern sports club. Members register an account, log
              in, view available Badminton and Tennis courts, pick a date and open 1-hour slot,
              complete payment, and receive a unique Booking ID.
            </p>
            <h3 className="font-bold text-base text-[#1e3a5f]">1.2 Background</h3>
            <p>
              Sports clubs handle dozens of daily hourly reservations across indoor Badminton courts
              and outdoor or indoor Tennis courts. When managed manually, double-bookings occur
              frequently, maintenance schedules are overlooked, and tracking member history or total
              revenue becomes error-prone.
            </p>
            <h3 className="font-bold text-base text-[#1e3a5f]">1.3 Motivation</h3>
            <p>
              This project applies Object-Oriented Programming with Java, JDBC database
              connectivity, input validation, cryptographic password hashing, and relational SQL
              constraints to solve a real-world facility scheduling problem.
            </p>
            <h3 className="font-bold text-base text-[#1e3a5f]">1.4 Scope of the Project</h3>
            <p>
              The system covers member registration, login and password reset, Badminton and Tennis
              court display with images and hourly pricing, live time-slot availability checking,
              transactional booking and payment confirmation, booking history with cancellation, and
              a separate administrator dashboard for court, user, booking, and revenue management.
            </p>
          </div>
        </ReportSectionPage>

        {/* CHAPTER 2 */}
        <ReportSectionPage pageNumber={7} title="CHAPTER 2 — PROBLEM STATEMENT AND OBJECTIVES">
          <div className="space-y-4 text-justify leading-7">
            <h3 className="font-bold text-base text-[#1e3a5f]">2.1 Problem Statement</h3>
            <p>
              Sports club staff must track member profiles, court conditions, hourly slots, and
              payments simultaneously. Manual registers cannot enforce real-time slot uniqueness,
              leading to conflicting reservations for the same court, date, and time slot.
            </p>
            <h3 className="font-bold text-base text-[#1e3a5f]">2.2 Objectives</h3>
            <ol className="list-decimal list-inside space-y-1.5">
              <li>Provide secure member registration, login, and password reset modules.</li>
              <li>Display Badminton and Tennis courts with images, court numbers, types, and rates.</li>
              <li>Check real-time availability and prevent duplicate bookings for the same slot.</li>
              <li>Record payments, generate unique Booking IDs, and display clear confirmations.</li>
              <li>Provide an Admin Console to manage courts, users, approvals, and total revenue.</li>
            </ol>
            <h3 className="font-bold text-base text-[#1e3a5f]">2.3 Existing System</h3>
            <ul className="list-disc list-inside space-y-1">
              <li>Manual logbooks cause overlapping bookings and slow slot verification.</li>
              <li>Members cannot check court availability remotely before visiting the club.</li>
              <li>Calculating daily or monthly court revenue requires manual reconciliation.</li>
            </ul>
            <h3 className="font-bold text-base text-[#1e3a5f]">2.4 Proposed System</h3>
            <p>
              A centralised Java + MySQL database system enforces a unique active-slot constraint on{' '}
              <code>(court_id, booking_date, time_slot)</code>, validates all inputs, hashes
              passwords securely, and synchronises member dashboards with the administrator console.
            </p>
          </div>
        </ReportSectionPage>

        {/* CHAPTER 3 */}
        <ReportSectionPage pageNumber={8} title="CHAPTER 3 — REQUIREMENTS ANALYSIS">
          <h3 className="font-bold text-base text-[#1e3a5f] mb-2">
            3.1 Functional Requirements (Table 3.1)
          </h3>
          <table className="w-full border-collapse border border-gray-500 text-xs mb-6">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-gray-500 p-2 w-20">ID</th>
                <th className="border border-gray-500 p-2">Requirement</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['FR-01', 'The system shall allow members to register with full name, email, phone, username, and password.'],
                ['FR-02', 'The system shall authenticate members and administrators from the database and provide Forgot Password reset.'],
                ['FR-03', 'The system shall display Badminton and Tennis courts with pictures, court number, surface type, price/hour, and status.'],
                ['FR-04', 'The system shall allow members to select sport, court, date, and available time slot and calculate booking price.'],
                ['FR-05', 'The system shall prevent duplicate bookings for the same court, date, and active time slot.'],
                ['FR-06', 'The system shall record payments, generate a unique Booking ID, and display confirmation details.'],
                ['FR-07', 'The system shall allow members to view upcoming/previous bookings and cancel upcoming reservations.'],
                ['FR-08', 'The administrator shall add, update, and delete courts, approve/reject bookings, manage users, and view total revenue.'],
              ].map(([id, desc]) => (
                <tr key={id}>
                  <td className="border border-gray-500 p-2 font-bold">{id}</td>
                  <td className="border border-gray-500 p-2">{desc}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="font-bold text-base text-[#1e3a5f] mb-2">
            3.2 Software &amp; Hardware Requirements (Tables 3.2 &amp; 3.3)
          </h3>
          <table className="w-full border-collapse border border-gray-500 text-xs">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-gray-500 p-2 w-44">Component</th>
                <th className="border border-gray-500 p-2">Specification</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="border border-gray-500 p-2 font-semibold">Programming Language</td><td className="border border-gray-500 p-2">Java (JDK 17 or compatible)</td></tr>
              <tr><td className="border border-gray-500 p-2 font-semibold">Frontend / UI</td><td className="border border-gray-500 p-2">Java Swing (Desktop) &amp; Modern Web UI</td></tr>
              <tr><td className="border border-gray-500 p-2 font-semibold">Database &amp; Connectivity</td><td className="border border-gray-500 p-2">MySQL 8.x with JDBC (MySQL Connector/J 8.4.0)</td></tr>
              <tr><td className="border border-gray-500 p-2 font-semibold">IDE / Tools</td><td className="border border-gray-500 p-2">NetBeans / IntelliJ IDEA / Maven</td></tr>
              <tr><td className="border border-gray-500 p-2 font-semibold">Hardware</td><td className="border border-gray-500 p-2">Dual-core CPU, 4 GB RAM (8 GB recommended), 1 GB storage</td></tr>
            </tbody>
          </table>
        </ReportSectionPage>

        {/* CHAPTER 4: SYSTEM DESIGN */}
        <ReportSectionPage pageNumber={9} title="CHAPTER 4 — SYSTEM DESIGN">
          <div className="space-y-5">
            <div>
              <h3 className="font-bold text-base text-[#1e3a5f] mb-2">4.1 System Architecture</h3>
              <p className="text-sm text-justify mb-3">
                The application follows a three-layer architecture separating the Presentation Layer,
                Application &amp; Validation Layer, and Data Layer (Figure 4.1).
              </p>
              <svg viewBox="0 0 680 230" className="w-full border border-slate-200 rounded bg-white p-2">
                <rect x="20" y="25" width="150" height="54" rx="6" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.5" />
                <text x="95" y="48" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#7c2d12">CLUB MEMBER</text>
                <text x="95" y="65" textAnchor="middle" fontSize="10" fill="#7c2d12">(Register / Book / Cancel)</text>

                <rect x="240" y="25" width="200" height="54" rx="6" fill="#eff6ff" stroke="#1d4ed8" strokeWidth="1.5" />
                <text x="340" y="48" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#1e3a8a">PRESENTATION LAYER</text>
                <text x="340" y="65" textAnchor="middle" fontSize="10" fill="#1e3a8a">Java Swing UI / Web Views</text>

                <rect x="510" y="25" width="150" height="54" rx="6" fill="#fff7ed" stroke="#c2410c" strokeWidth="1.5" />
                <text x="585" y="48" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#7c2d12">ADMINISTRATOR</text>
                <text x="585" y="65" textAnchor="middle" fontSize="10" fill="#7c2d12">(Courts / Approvals / Revenue)</text>

                <rect x="215" y="102" width="250" height="52" rx="6" fill="#ecfdf5" stroke="#15803d" strokeWidth="1.5" />
                <text x="340" y="124" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#14532d">APPLICATION LAYER</text>
                <text x="340" y="141" textAnchor="middle" fontSize="10" fill="#14532d">Auth · Validation · Slot Lock · Payment</text>

                <rect x="235" y="172" width="210" height="46" rx="6" fill="#fefce8" stroke="#a16207" strokeWidth="1.5" />
                <text x="340" y="192" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#713f12">DATA LAYER</text>
                <text x="340" y="208" textAnchor="middle" fontSize="10" fill="#713f12">MySQL (sports_club_db) via JDBC</text>

                <line x1="170" y1="52" x2="240" y2="52" stroke="#334155" strokeWidth="1.5" />
                <line x1="510" y1="52" x2="440" y2="52" stroke="#334155" strokeWidth="1.5" />
                <line x1="340" y1="79" x2="340" y2="102" stroke="#334155" strokeWidth="1.5" />
                <line x1="340" y1="154" x2="340" y2="172" stroke="#334155" strokeWidth="1.5" />
              </svg>
              <div className="text-center text-xs font-semibold mt-1">
                Figure 4.1: High-level system architecture
              </div>
            </div>

            <div>
              <h3 className="font-bold text-base text-[#1e3a5f] mb-2">
                4.2 Database Design (Tables in <code>sports_club_db</code>)
              </h3>
              <table className="w-full border-collapse border border-gray-500 text-xs">
                <thead>
                  <tr className="bg-slate-100">
                    <th className="border border-gray-500 p-2 w-28">Table</th>
                    <th className="border border-gray-500 p-2">Columns &amp; Key Constraints</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td className="border border-gray-500 p-2 font-bold">users</td>
                    <td className="border border-gray-500 p-2"><code>user_id</code> (PK), <code>full_name</code>, <code>email</code> (UNIQUE), <code>phone</code>, <code>username</code> (UNIQUE), <code>password_hash</code>, <code>salt</code>, <code>status</code></td>
                  </tr>
                  <tr>
                    <td className="border border-gray-500 p-2 font-bold">admin</td>
                    <td className="border border-gray-500 p-2"><code>admin_id</code> (PK), <code>full_name</code>, <code>username</code> (UNIQUE), <code>email</code> (UNIQUE), <code>password_hash</code>, <code>salt</code></td>
                  </tr>
                  <tr>
                    <td className="border border-gray-500 p-2 font-bold">courts</td>
                    <td className="border border-gray-500 p-2"><code>court_id</code> (PK), <code>court_number</code> (UNIQUE), <code>court_name</code>, <code>sport_type</code> (BADMINTON/TENNIS), <code>court_type</code>, <code>price_per_hour</code>, <code>availability_status</code>, <code>image_path</code></td>
                  </tr>
                  <tr>
                    <td className="border border-gray-500 p-2 font-bold">bookings</td>
                    <td className="border border-gray-500 p-2"><code>booking_id</code> (PK), <code>booking_code</code> (UNIQUE), <code>user_id</code> (FK), <code>court_id</code> (FK), <code>booking_date</code>, <code>time_slot</code>, <code>total_price</code>, <code>booking_status</code>, <code>UNIQUE(active_slot_key)</code></td>
                  </tr>
                  <tr>
                    <td className="border border-gray-500 p-2 font-bold">payments</td>
                    <td className="border border-gray-500 p-2"><code>payment_id</code> (PK), <code>transaction_ref</code> (UNIQUE), <code>booking_id</code> (FK, UNIQUE), <code>user_id</code> (FK), <code>amount</code>, <code>payment_method</code>, <code>payment_status</code>, <code>paid_at</code></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </ReportSectionPage>

        {/* CHAPTER 5: IMPLEMENTATION */}
        <ReportSectionPage pageNumber={10} title="CHAPTER 5 — IMPLEMENTATION">
          <div className="space-y-4">
            <h3 className="font-bold text-base text-[#1e3a5f]">
              5.1 Java Concepts Used (Table 5.1)
            </h3>
            <table className="w-full border-collapse border border-gray-500 text-xs">
              <thead>
                <tr className="bg-slate-100">
                  <th className="border border-gray-500 p-2 w-40">Java Concept</th>
                  <th className="border border-gray-500 p-2">Where / How It Is Used</th>
                </tr>
              </thead>
              <tbody>
                <tr><td className="border border-gray-500 p-2 font-semibold">Classes &amp; Objects</td><td className="border border-gray-500 p-2"><code>User</code>, <code>Admin</code>, <code>Court</code>, <code>Booking</code>, and <code>PaymentRecord</code> model club entities.</td></tr>
                <tr><td className="border border-gray-500 p-2 font-semibold">Encapsulation</td><td className="border border-gray-500 p-2">Model fields are private and exposed via validated getter/setter methods.</td></tr>
                <tr><td className="border border-gray-500 p-2 font-semibold">Inheritance</td><td className="border border-gray-500 p-2">GUI screens extend <code>JFrame</code>, <code>JPanel</code>, and <code>JDialog</code>.</td></tr>
                <tr><td className="border border-gray-500 p-2 font-semibold">DAO &amp; JDBC</td><td className="border border-gray-500 p-2"><code>UserDAO</code>, <code>CourtDAO</code>, <code>BookingDAO</code>, and <code>PaymentDAO</code> isolate SQL via <code>PreparedStatement</code>.</td></tr>
                <tr><td className="border border-gray-500 p-2 font-semibold">Transactions</td><td className="border border-gray-500 p-2"><code>BookingDAO.createBookingWithPayment()</code> locks slots and commits booking + payment atomically.</td></tr>
              </tbody>
            </table>

            <h3 className="font-bold text-base text-[#1e3a5f] pt-2">
              5.2 Booking Algorithm / Pseudocode
            </h3>
            <ol className="list-decimal list-inside text-sm space-y-1.5 leading-6">
              <li>Member logs in via <code>Login</code>; credentials verified against salted SHA-256 hash.</li>
              <li>Member opens <code>CourtBooking</code>, picks Sport Type, Court, and Date.</li>
              <li>System queries booked slots for that court and date and disables reserved slots.</li>
              <li>Member selects an available slot, reviews hourly price, and proceeds to <code>Payment</code>.</li>
              <li>Inside a JDBC transaction, system re-verifies slot availability, inserts booking and payment rows, generates unique Booking ID, and shows Confirmation Receipt.</li>
            </ol>
          </div>
        </ReportSectionPage>

        {/* CHAPTER 6: TESTING & SCREENSHOTS */}
        <ReportSectionPage pageNumber={11} title="CHAPTER 6 — TESTING AND RESULTS">
          <h3 className="font-bold text-base text-[#1e3a5f] mb-2">
            6.1 Test Cases (Table 6.1)
          </h3>
          <table className="w-full border-collapse border border-gray-500 text-xs mb-6">
            <thead>
              <tr className="bg-slate-100">
                <th className="border border-gray-500 p-2 w-16">ID</th>
                <th className="border border-gray-500 p-2">Input / Condition</th>
                <th className="border border-gray-500 p-2">Expected Result</th>
                <th className="border border-gray-500 p-2 w-20">Status</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['TC-01', 'Valid member registration details', 'Account saved in users table with salted hash', 'Pass'],
                ['TC-02', 'Duplicate username or email registration', 'Validation error shown; duplicate rejected', 'Pass'],
                ['TC-03', 'Valid member login & Forgot Password reset', 'UserDashboard opens; password updated in DB', 'Pass'],
                ['TC-04', 'Select court, date, and open time slot + pay', 'Booking & payment committed; unique Booking ID shown', 'Pass'],
                ['TC-05', 'Attempt booking same court, date, and slot twice', 'Slot disabled & duplicate rejected by DB constraint', 'Pass'],
                ['TC-06', 'Member cancels upcoming reservation', 'Booking marked CANCELLED; payment REFUNDED; slot freed', 'Pass'],
                ['TC-07', 'Admin adds/edits court & approves/rejects booking', 'Changes persist in MySQL and update total revenue', 'Pass'],
              ].map(([id, inp, exp, st]) => (
                <tr key={id}>
                  <td className="border border-gray-500 p-2 font-bold">{id}</td>
                  <td className="border border-gray-500 p-2">{inp}</td>
                  <td className="border border-gray-500 p-2">{exp}</td>
                  <td className="border border-gray-500 p-2 font-bold text-[#109E59]">{st}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <h3 className="font-bold text-base text-[#1e3a5f] mb-3">
            6.2 Output Screenshots
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SCREENSHOTS.map((shot) => (
              <figure key={shot.src} className="border border-gray-300 p-2 rounded bg-white">
                <img
                  src={shot.src}
                  alt={shot.caption}
                  className="w-full h-44 object-cover border border-gray-200"
                />
                <figcaption className="text-[11px] text-gray-700 mt-2 leading-snug">
                  {shot.caption}
                </figcaption>
              </figure>
            ))}
          </div>
        </ReportSectionPage>

        {/* CHAPTER 7 & REFERENCES */}
        <ReportSectionPage pageNumber={12} title="CHAPTER 7 — CONCLUSION & REFERENCES">
          <div className="space-y-4 text-justify leading-7">
            <h3 className="font-bold text-base text-[#1e3a5f]">7.1 Conclusion</h3>
            <p>
              The Sports Club Badminton/Tennis Court Booking System replaces manual scheduling with
              a dependable database-backed application. It ensures accurate member registration,
              live availability checks, atomic booking and payment confirmation, and centralised
              administration of courts, bookings, users, and revenue.
            </p>
            <h3 className="font-bold text-base text-[#1e3a5f]">7.2 Future Enhancements</h3>
            <ul className="list-disc list-inside space-y-1 text-sm">
              <li>Automated email and SMS booking confirmation reminders.</li>
              <li>Coach reservation and tournament bracket scheduling.</li>
              <li>QR-code gate check-in at the sports club reception desk.</li>
            </ul>

            <h3 className="font-bold text-base text-[#1e3a5f] pt-3">REFERENCES</h3>
            <ol className="list-decimal list-inside space-y-1.5 text-sm">
              <li>H. Schildt, <em>Java: The Complete Reference</em>, McGraw-Hill Education.</li>
              <li>Oracle, <em>Java Swing &amp; JDBC Tutorials</em>, docs.oracle.com.</li>
              <li>Oracle, <em>MySQL 8.0 Reference Manual</em>, dev.mysql.com/doc.</li>
            </ol>
          </div>
        </ReportSectionPage>

        {/* APPENDIX A & B */}
        <ReportSectionPage pageNumber={13} title="APPENDIX A & B — SOURCE STRUCTURE & USER GUIDE">
          <div className="space-y-4 text-sm">
            <h3 className="font-bold text-base text-[#1e3a5f]">A.1 Java Project Folder Structure</h3>
            <pre className="bg-slate-100 p-3 rounded text-xs font-mono leading-5 overflow-x-auto">
{`sports-club-booking/
├── pom.xml
├── database/sports_club_db.sql
└── src/main/
    ├── java/com/sportsclub/
    │   ├── Main.java
    │   ├── db/DatabaseConnection.java
    │   ├── model/{Admin,Booking,Court,PaymentRecord,User}.java
    │   ├── dao/{BookingDAO,CourtDAO,PaymentDAO,UserDAO}.java
    │   ├── util/{PasswordUtil,UITheme,ValidationUtil}.java
    │   └── ui/{AdminDashboard,BookingHistory,CourtBooking,CourtManagement,Login,Payment,Register,UserDashboard}.java
    └── resources/{db.properties, images/...}`}
            </pre>

            <h3 className="font-bold text-base text-[#1e3a5f]">B.1 Setup &amp; Execution Steps</h3>
            <ol className="list-decimal list-inside space-y-1.5 leading-6">
              <li>Install JDK 17+ and MySQL Server 8.0+.</li>
              <li>Execute <code>database/sports_club_db.sql</code> to create <code>sports_club_db</code> and sample data.</li>
              <li>Configure your MySQL username and password in <code>src/main/resources/db.properties</code>.</li>
              <li>Open <code>pom.xml</code> in IntelliJ IDEA or NetBeans and run <code>com.sportsclub.Main</code>.</li>
              <li>Sign in with Member <code>alex_morgan / Member@123</code> or Admin <code>admin / Admin@123</code>.</li>
            </ol>
          </div>
        </ReportSectionPage>
      </div>
    </div>
  );
}

function ReportSectionPage({
  pageNumber,
  title,
  children,
}: {
  pageNumber: number;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <article className="report-page p-8 md:p-12 min-h-[1040px] flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between text-xs text-gray-600 border-b border-gray-400 pb-1.5 mb-6">
          <span>Sports Club Badminton/Tennis Court Booking System</span>
          <span>Java Micro Project Report</span>
        </div>

        <h2 className="text-xl font-bold text-center text-[#1e3a5f] tracking-wide mb-6">
          {title}
        </h2>

        {children}
      </div>

      <div className="flex items-center justify-between text-xs text-gray-600 border-t border-gray-400 pt-1.5 mt-8">
        <span>Department of Computer Science and Engineering</span>
        <span>Page {pageNumber}</span>
      </div>
    </article>
  );
}
