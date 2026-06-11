const fs = require('fs');

function convertHtmlToJsx(htmlFile, jsxFile, componentName) {
    let html = fs.readFileSync(htmlFile, 'utf8');
    
    // Extract everything between <main ...> and </main>
    let mainMatch = html.match(/<main[^>]*>([\s\S]*?)<\/main>/i);
    if (!mainMatch) {
        // Fallback: extract body content except header
        mainMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    }
    
    let content = mainMatch ? mainMatch[0] : html;
    
    // Quick JSX conversions
    content = content.replace(/class=/g, 'className=')
                     .replace(/for=/g, 'htmlFor=')
                     .replace(/<img([^>]+)>/g, (match, p1) => {
                         if (!p1.endsWith('/')) {
                             return `<img${p1} />`;
                         }
                         return match;
                     })
                     .replace(/<input([^>]+)>/g, (match, p1) => {
                         if (!p1.endsWith('/')) {
                             return `<input${p1} />`;
                         }
                         return match;
                     })
                     .replace(/<br>/g, '<br />')
                     .replace(/<hr([^>]*)>/g, (match, p1) => {
                         if (!p1.endsWith('/')) {
                             return `<hr${p1} />`;
                         }
                         return match;
                     })
                     .replace(/<!--([\s\S]*?)-->/g, '{/* $1 */}')
                     .replace(/stroke-width=/g, 'strokeWidth=')
                     .replace(/stroke-linecap=/g, 'strokeLinecap=')
                     .replace(/stroke-linejoin=/g, 'strokeLinejoin=')
                     .replace(/fill-opacity=/g, 'fillOpacity=')
                     .replace(/fill-rule=/g, 'fillRule=')
                     .replace(/clip-rule=/g, 'clipRule=')
                     .replace(/clip-path=/g, 'clipPath=')
                     .replace(/xmlns:xlink=/g, 'xmlnsXlink=');

    // Remove the TopNavBar and script tags if included in body match
    content = content.replace(/<header[^>]*>[\s\S]*?<\/header>/gi, '');
    content = content.replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '');
    
    const jsxTemplate = `import React from 'react';
import { useAuth } from '../context/AuthContext';

function ${componentName}() {
  const { user } = useAuth();

  return (
    <div className="flex-1 bg-background">
      ${content}
    </div>
  );
}

export default ${componentName};
`;
    
    fs.writeFileSync(jsxFile, jsxTemplate);
    console.log(`Created ${jsxFile}`);
}

convertHtmlToJsx('profile_page.html', 'src/pages/ProfilePage.jsx', 'ProfilePage');
convertHtmlToJsx('recruiter_dashboard.html', 'src/pages/RecruiterDashboard.jsx', 'RecruiterDashboard');
convertHtmlToJsx('admin_panel.html', 'src/pages/AdminPanel.jsx', 'AdminPanel');
