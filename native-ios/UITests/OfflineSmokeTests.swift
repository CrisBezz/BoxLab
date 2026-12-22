import XCTest

final class OfflineSmokeTests: XCTestCase {
    func testBundledModelAndDocumentWorkflow() {
        let app = XCUIApplication()
        app.launchArguments = ["--boxlab-smoke"]
        app.launch()
        let receipt = app.staticTexts["BoxLabReceipt"]
        let finished = NSPredicate(format: "label BEGINSWITH %@ OR label BEGINSWITH %@ OR label BEGINSWITH %@", "SMOKE PASS", "SMOKE FAIL", "BoxLab could not start")
        XCTAssertEqual(XCTWaiter.wait(for: [XCTNSPredicateExpectation(predicate: finished, object: receipt)], timeout: 120), .completed, "No smoke result: \(receipt.label)")
        XCTAssertTrue(receipt.label.hasPrefix("SMOKE PASS"), receipt.label)
    }
}
