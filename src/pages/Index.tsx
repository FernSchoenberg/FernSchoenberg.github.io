import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Github, Mail, Instagram, Plane } from "lucide-react";

const Index = () => {
  const [showResume, setShowResume] = useState(false);
  const [showContact, setShowContact] = useState(false);
  const [planes, setPlanes] = useState<{ id: number; height: number }[]>([]);
  const [clouds, setClouds] = useState<{ id: number; height: number; speed: number }[]>([]);

  useEffect(() => {
    const createPlane = () => {
      const height = Math.random() * 70;
      const id = Date.now();
      setPlanes(prev => [...prev, { id, height }]);
      setTimeout(() => {
        setPlanes(prev => prev.filter(plane => plane.id !== id));
      }, 15000);
    };

    const interval = setInterval(createPlane, 10000);
    createPlane();

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const createCloud = () => {
      const height = Math.random() * 90;
      const speed = 30 + Math.random() * 20;
      const id = Date.now();
      setClouds(prev => [...prev, { id, height, speed }]);
      setTimeout(() => {
        setClouds(prev => prev.filter(cloud => cloud.id !== id));
      }, speed * 1000);
    };

    const interval = setInterval(createCloud, 15000);
    createCloud();

    return () => clearInterval(interval);
  }, []);

  const languages = ["Python", "Java", "C++"];

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative overflow-hidden">
      {clouds.map(cloud => (
        <div
          key={cloud.id}
          className="absolute"
          style={{
            top: `${cloud.height}vh`,
            animation: `moveCloud ${cloud.speed}s linear`,
            fontSize: '5rem',
            opacity: 0.3,
            color: 'white'
          }}
        >
          ☁️
        </div>
      ))}
      
      {planes.map(plane => (
        <div
          key={plane.id}
          className="absolute"
          style={{ 
            top: `${plane.height}vh`,
            animation: 'flyPlane 15s linear',
            left: '-100px'
          }}
        >
          <Plane className="text-white/80 transform rotate-45" />
        </div>
      ))}
      
      <div className="max-w-3xl w-full space-y-8 animate-fade-in z-10">
        <div className="text-center space-y-2">
          <h1 className="text-6xl md:text-7xl font-bold text-white mb-2">
            Fern Schoenberg
          </h1>
          <p className="text-white/90 text-lg">ASEL Student</p>
        </div>

        <div className="flex flex-wrap justify-center gap-4 mb-12">
          {languages.map((lang) => (
            <span key={lang} className="language-tag">
              {lang}
            </span>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Button
            onClick={() => {
              setShowResume(!showResume);
              setShowContact(false);
            }}
            className="w-full sm:w-48 bg-sky-500 hover:bg-sky-600 font-space-grotesk"
          >
            {showResume ? "Hide Resume" : "View Resume"}
          </Button>
          <Button
            onClick={() => {
              setShowContact(!showContact);
              setShowResume(false);
            }}
            className="w-full sm:w-48 bg-sky-500 hover:bg-sky-600 font-space-grotesk"
          >
            {showContact ? "Hide Contact" : "Contact Info"}
          </Button>
        </div>

        {showResume && (
          <div className="mt-8 p-6 bg-black/30 backdrop-blur-sm rounded-lg text-left animate-fade-in">
            <div className="prose prose-invert max-w-none">
              <h2 className="text-2xl font-bold mb-6">Work Experience</h2>
              
              <div className="mb-8">
                <h3 className="text-xl font-semibold">Camp Counselor (Seasonal)</h3>
                <p className="text-gray-300">Camp Orchard Hill-Dallas, PA</p>
                <p className="text-gray-400">July 2023 to Present</p>
                <ul className="list-disc ml-4 mt-2">
                  <li>Supervised and ensured the safety of a group of 10-25 campers during daily activities as well as at night</li>
                  <li>Provided guidance and support to campers in developing social skills, conflict resolution, and teamwork</li>
                </ul>
              </div>

              <div className="mb-8">
                <h3 className="text-xl font-semibold">Cashier</h3>
                <p className="text-gray-300">Mission BBQ-Blue Bell, PA</p>
                <p className="text-gray-400">September 2021 to September 2022</p>
                <ul className="list-disc ml-4 mt-2">
                  <li>Helped check customers out, customize orders, and assist customers with the menu</li>
                  <li>Assisted with opening and closing duties</li>
                  <li>Assisted with food preparation</li>
                </ul>
              </div>

              <h2 className="text-2xl font-bold mb-6">Education</h2>
              
              <div className="mb-8">
                <h3 className="text-xl font-semibold">B.S. in Aviation Flight Technology and Operation</h3>
                <p className="text-gray-300">Bowling Green State University-Main Campus - Bowling Green, OH</p>
                <p className="text-gray-400">August 2023 to Present</p>
              </div>

              <div className="mb-8">
                <h3 className="text-xl font-semibold">High School Diploma</h3>
                <p className="text-gray-300">Wissahickon High School - Ambler, PA</p>
                <p className="text-gray-400">August 2019 to August 2023</p>
              </div>

              <h2 className="text-2xl font-bold mb-6">Skills</h2>
              <ul className="list-disc ml-4">
                <li>Experience with Children</li>
                <li>Microsoft Excel (4 years)</li>
                <li>Python (9 years)</li>
                <li>C++ (4 years)</li>
                <li>Java (3 years)</li>
              </ul>

              <h2 className="text-2xl font-bold mb-6 mt-8">Certifications and Licenses</h2>
              <div>
                <h3 className="text-xl font-semibold">Student Pilot</h3>
                <p className="text-gray-400">August 2023 to Present</p>
              </div>
            </div>
          </div>
        )}

        {showContact && (
          <div className="mt-8 p-6 bg-black/30 rounded-lg backdrop-blur-sm animate-fade-in">
            <div className="space-y-4">
              <a
                href="https://github.com/FernSchoenberg"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
              >
                <Github size={20} />
                <span>FernSchoenberg</span>
              </a>
              <a
                href="mailto:jamesschoenberg29@gmail.com"
                className="contact-link"
              >
                <Mail size={20} />
                <span>jamesschoenberg29@gmail.com</span>
              </a>
              <a
                href="https://instagram.com/schoenberg_james"
                target="_blank"
                rel="noopener noreferrer"
                className="contact-link"
              >
                <Instagram size={20} />
                <span>schoenberg_james</span>
              </a>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Index;
